import { ActiveUser } from '@/common/decorators/active-user.decorator';
import { User } from '@/users/entities/user.entity';
import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CreateCaseDto } from '../dtos/create-case.dto';
import { CreateTouchpointDto } from '../dtos/create-touchpoint.dto';
import { GetCasesQueryDto } from '../dtos/get-cases-query.dto';
import { UpdateCaseStatusDto } from '../dtos/update-case-status.dto';
import { CasesService } from '../providers/cases.service';

@ApiTags('Cases')
@ApiBearerAuth()
@Controller('cases')
export class CasesController {
  constructor(private readonly casesService: CasesService) {}

  @ApiOperation({ summary: 'Create a new case' })
  @ApiResponse({ status: 201, description: 'Case created successfully' })
  @ApiBody({ type: CreateCaseDto })
  @Post()
  async createCase(@Body() createCaseDto: CreateCaseDto) {
    return await this.casesService.createCase(createCaseDto);
  }

  @ApiOperation({
    summary: 'Get all cases with filters, search, and pagination',
  })
  @ApiResponse({ status: 200, description: 'List of cases' })
  @Get()
  async getCases(@Query() query: GetCasesQueryDto) {
    return await this.casesService.getCases(query);
  }

  @ApiOperation({ summary: 'Get a case by ID with touchpoints and audits' })
  @ApiResponse({ status: 200, description: 'Case details' })
  @ApiParam({ name: 'id', type: Number })
  @Get(':id')
  async getCaseById(@Param('id', ParseIntPipe) id: number) {
    return await this.casesService.getCaseById(id);
  }

  @ApiOperation({ summary: 'Update case status' })
  @ApiResponse({ status: 200, description: 'Case status updated' })
  @ApiParam({ name: 'id', type: Number })
  @ApiBody({ type: UpdateCaseStatusDto })
  @Patch(':id/status')
  async updateCaseStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateCaseStatusDto: UpdateCaseStatusDto,
    @ActiveUser() user: User,
  ) {
    return await this.casesService.updateCaseStatus(
      id,
      updateCaseStatusDto,
      user.name,
    );
  }

  @ApiOperation({ summary: 'Add a touchpoint to a case' })
  @ApiResponse({ status: 201, description: 'Touchpoint created' })
  @ApiParam({ name: 'id', type: Number })
  @ApiBody({ type: CreateTouchpointDto })
  @Post(':id/touchpoints')
  async createTouchpoint(
    @Param('id', ParseIntPipe) id: number,
    @Body() createTouchpointDto: CreateTouchpointDto,
  ) {
    return await this.casesService.createTouchpoint(id, createTouchpointDto);
  }
}
