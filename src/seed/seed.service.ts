import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Case } from '@/cases/entities/case.entity';
import { Touchpoint } from '@/cases/entities/touchpoint.entity';
import { CaseStatus } from '@/cases/enums/case-status.enum';
import { Priority } from '@/cases/enums/priority.enum';
import { TargetType } from '@/cases/enums/target-type.enum';
import { TouchpointType } from '@/cases/enums/touchpoint-type.enum';

@Injectable()
export class SeedService implements OnModuleInit {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    @InjectRepository(Case)
    private readonly caseRepository: Repository<Case>,
    @InjectRepository(Touchpoint)
    private readonly touchpointRepository: Repository<Touchpoint>,
  ) {}

  async onModuleInit() {
    const count = await this.caseRepository.count();
    if (count > 0) {
      this.logger.log('Cases table already has data — skipping seed.');
      return;
    }

    this.logger.log('Seeding database...');
    await this.seed();
    this.logger.log('Database seeded successfully.');
  }

  private async seed() {
    const casesData: Partial<Case>[] = [
      {
        resident_name: 'Alice Johnson',
        source_facility: 'Sunrise Senior Living',
        target_type: TargetType.AL,
        target_name: 'Oakwood Assisted Living',
        status: CaseStatus.NEW,
        priority: Priority.HIGH,
        notes: 'Urgent placement needed due to facility closure.',
      },
      {
        resident_name: 'Bob Martinez',
        source_facility: 'Green Valley Hospital',
        target_type: TargetType.IL,
        target_name: 'Lakeview Independent Living',
        status: CaseStatus.IN_REVIEW,
        priority: Priority.MEDIUM,
        notes: 'Family prefers location near downtown.',
      },
      {
        resident_name: 'Carol Williams',
        source_facility: 'Harmony Health Center',
        target_type: TargetType.AL,
        target_name: 'Pine Ridge Assisted Living',
        status: CaseStatus.WAITLISTED,
        priority: Priority.LOW,
        notes: 'Waitlisted — preferred facility at capacity.',
      },
      {
        resident_name: 'David Chen',
        source_facility: 'Meadows Rehabilitation',
        target_type: TargetType.IL,
        target_name: 'Silver Creek Independent Living',
        status: CaseStatus.OPTIONS_SENT,
        priority: Priority.HIGH,
        notes: 'Three options sent to family for review.',
      },
      {
        resident_name: 'Eleanor Davis',
        source_facility: 'Riverside Medical Center',
        target_type: TargetType.AL,
        target_name: 'Willow Springs Assisted Living',
        status: CaseStatus.TOUR_SCHEDULED,
        priority: Priority.MEDIUM,
        notes: 'Tour scheduled for next Tuesday.',
      },
      {
        resident_name: 'Frank Thompson',
        source_facility: 'Heritage Care Home',
        target_type: TargetType.AL,
        target_name: 'Magnolia Gardens',
        status: CaseStatus.PLACED,
        priority: Priority.LOW,
        notes: 'Successfully placed. Family satisfied.',
      },
      {
        resident_name: 'Grace Lee',
        source_facility: 'Summit Health Facility',
        target_type: TargetType.IL,
        target_name: 'Birchwood Independent Living',
        status: CaseStatus.CLOSED_LOST,
        priority: Priority.MEDIUM,
        notes: 'Family decided to keep resident at home.',
      },
      {
        resident_name: 'Henry Patel',
        source_facility: 'Valley View Hospital',
        target_type: TargetType.AL,
        target_name: 'Cedar Lane Assisted Living',
        status: CaseStatus.NEW,
        priority: Priority.HIGH,
        notes: 'Referral received this morning.',
      },
      {
        resident_name: 'Irene Garcia',
        source_facility: 'Crestwood Nursing Home',
        target_type: TargetType.IL,
        target_name: 'Elm Street Independent Living',
        status: CaseStatus.IN_REVIEW,
        priority: Priority.LOW,
        notes: 'Reviewing insurance coverage options.',
      },
      {
        resident_name: 'Jack Robinson',
        source_facility: 'Brookside Rehab Center',
        target_type: TargetType.AL,
        target_name: 'Maple Court Assisted Living',
        status: CaseStatus.WAITLISTED,
        priority: Priority.HIGH,
        notes: 'Second waitlisted case — high priority override.',
      },
      {
        resident_name: 'Karen White',
        source_facility: 'Lakeshore Medical',
        target_type: TargetType.IL,
        target_name: 'Aspen Grove Independent Living',
        status: CaseStatus.OPTIONS_SENT,
        priority: Priority.MEDIUM,
        notes: 'Awaiting family response on two options.',
      },
      {
        resident_name: 'Leonard Brown',
        source_facility: 'Pinecrest Care Facility',
        target_type: TargetType.AL,
        target_name: 'Rosewood Assisted Living',
        status: CaseStatus.TOUR_SCHEDULED,
        priority: Priority.HIGH,
        notes: 'Tour confirmed for Friday afternoon.',
      },
    ];

    const savedCases = await this.caseRepository.save(
      this.caseRepository.create(casesData),
    );

    const touchpointsData: Partial<Touchpoint>[] = [
      // Case 1 — Alice Johnson
      { case: savedCases[0], type: TouchpointType.CALL, summary: 'Initial intake call with family.' },
      { case: savedCases[0], type: TouchpointType.EMAIL, summary: 'Sent facility brochure to daughter.' },
      // Case 2 — Bob Martinez
      { case: savedCases[1], type: TouchpointType.CALL, summary: 'Discussed care level requirements.' },
      { case: savedCases[1], type: TouchpointType.TEXT, summary: 'Texted availability update.' },
      { case: savedCases[1], type: TouchpointType.DOC, summary: 'Uploaded insurance documents.' },
      // Case 3 — Carol Williams (Waitlisted)
      { case: savedCases[2], type: TouchpointType.CALL, summary: 'Informed family about waitlist status.' },
      { case: savedCases[2], type: TouchpointType.EMAIL, summary: 'Sent waitlist confirmation email.' },
      // Case 4 — David Chen
      { case: savedCases[3], type: TouchpointType.EMAIL, summary: 'Emailed three facility options.' },
      { case: savedCases[3], type: TouchpointType.CALL, summary: 'Follow-up call to discuss options.' },
      // Case 5 — Eleanor Davis
      { case: savedCases[4], type: TouchpointType.TOUR, summary: 'Scheduled tour at Willow Springs.' },
      { case: savedCases[4], type: TouchpointType.CALL, summary: 'Confirmed tour date with family.' },
      { case: savedCases[4], type: TouchpointType.TEXT, summary: 'Sent tour reminder.' },
      // Case 6 — Frank Thompson (Placed)
      { case: savedCases[5], type: TouchpointType.DOC, summary: 'Finalized placement paperwork.' },
      // Case 7 — Grace Lee (Closed Lost)
      { case: savedCases[6], type: TouchpointType.CALL, summary: 'Family informed us of their decision.' },
      // Case 8 — Henry Patel
      { case: savedCases[7], type: TouchpointType.CALL, summary: 'Received referral call from hospital.' },
      { case: savedCases[7], type: TouchpointType.EMAIL, summary: 'Sent intake form to family.' },
      // Case 9 — Irene Garcia
      { case: savedCases[8], type: TouchpointType.DOC, summary: 'Uploaded insurance review documents.' },
      // Case 10 — Jack Robinson (Waitlisted)
      { case: savedCases[9], type: TouchpointType.CALL, summary: 'Discussed waitlist priority with family.' },
      { case: savedCases[9], type: TouchpointType.EMAIL, summary: 'Sent alternative facility suggestions.' },
      // Case 11 — Karen White
      { case: savedCases[10], type: TouchpointType.EMAIL, summary: 'Emailed two shortlisted options.' },
      { case: savedCases[10], type: TouchpointType.TEXT, summary: 'Follow-up text to check preference.' },
      // Case 12 — Leonard Brown
      { case: savedCases[11], type: TouchpointType.TOUR, summary: 'Tour booked at Rosewood.' },
      { case: savedCases[11], type: TouchpointType.CALL, summary: 'Pre-tour call with facility director.' },
    ];

    await this.touchpointRepository.save(
      this.touchpointRepository.create(touchpointsData),
    );
  }
}
