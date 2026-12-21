import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AccessTokenGuard } from './access-token.guard';
import { RefreshTokenProvider } from '../providers/refresh-token.provider';

// The guard imports UsersService via a `src/...` path jest cannot resolve.
jest.mock(
  'src/users/providers/users.service',
  () => ({ UsersService: class {} }),
  {
    virtual: true,
  },
);

const config = {
  secret: 'user-secret',
  secretRefresh: 'refresh-secret',
  audience: 'aud',
  issuer: 'iss',
};

const jwt = new JwtService({});
const sign = (payload: object, secret: string) =>
  jwt.signAsync(payload, {
    secret,
    audience: config.audience,
    issuer: config.issuer,
    expiresIn: 60,
  });

const ctx = (token: string) => {
  const request = { headers: { authorization: `Bearer ${token}` } };
  return {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
};

describe('AccessTokenGuard', () => {
  const usersService = { findById: jest.fn().mockResolvedValue({ id: 1 }) };
  const guard = new AccessTokenGuard(
    jwt,
    config as never,
    usersService as never,
  );

  it('accepts an access token', async () => {
    const token = await sign({ id: 1, token_use: 'access' }, config.secret);
    await expect(guard.canActivate(ctx(token))).resolves.toBe(true);
  });

  it('rejects a refresh token signed with the user secret', async () => {
    const token = await sign({ id: 1, token_use: 'refresh' }, config.secret);
    await expect(guard.canActivate(ctx(token))).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejects a token with no token_use claim', async () => {
    const token = await sign({ id: 1 }, config.secret);
    await expect(guard.canActivate(ctx(token))).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejects a refresh token signed with the refresh secret', async () => {
    const token = await sign(
      { id: 1, token_use: 'refresh' },
      config.secretRefresh,
    );
    await expect(guard.canActivate(ctx(token))).rejects.toThrow(
      UnauthorizedException,
    );
  });
});

describe('RefreshTokenProvider', () => {
  const usersService = { findById: jest.fn().mockResolvedValue({ id: 1 }) };
  const generateTokens = {
    generateLoginTokens: jest
      .fn()
      .mockResolvedValue({ accessToken: 'a', refreshToken: 'r' }),
  };
  const provider = new RefreshTokenProvider(
    jwt,
    usersService as never,
    generateTokens as never,
    config as never,
  );

  beforeEach(() => generateTokens.generateLoginTokens.mockClear());

  it('accepts a refresh token', async () => {
    const refreshToken = await sign(
      { id: 1, token_use: 'refresh' },
      config.secretRefresh,
    );
    await expect(provider.execute({ refreshToken })).resolves.toEqual({
      accessToken: 'a',
      refreshToken: 'r',
    });
  });

  it('rejects an access token', async () => {
    const refreshToken = await sign(
      { id: 1, token_use: 'access' },
      config.secret,
    );
    await expect(provider.execute({ refreshToken })).rejects.toThrow(
      UnauthorizedException,
    );
    expect(generateTokens.generateLoginTokens).not.toHaveBeenCalled();
  });

  it('rejects an access-type token signed with the refresh secret', async () => {
    const refreshToken = await sign(
      { id: 1, token_use: 'access' },
      config.secretRefresh,
    );
    await expect(provider.execute({ refreshToken })).rejects.toThrow(
      UnauthorizedException,
    );
    expect(generateTokens.generateLoginTokens).not.toHaveBeenCalled();
  });
});
