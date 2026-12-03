import type { DemoRole } from './auth.model';
import type { BusinessMember, Department, ResourceAllocation } from './enterprise-data.model';

export interface AvailabilityAdjustment {
  readonly id: string; readonly memberId: string; readonly start: string; readonly end: string;
  readonly dailyHours: number; readonly note: string;
}
export interface TimeEntry {
  readonly id: string; readonly day: string; readonly projectId: string; readonly taskId?: string;
  readonly minutes: number; readonly note: string;
}
export type SheetStatus = 'draft' | 'submitted' | 'approved' | 'rejected';
export interface Timesheet {
  readonly id: string; readonly memberId: string; readonly start: string; readonly status: SheetStatus;
  readonly entries: readonly TimeEntry[];
  readonly history: readonly { readonly status: SheetStatus; readonly actor: string; readonly timestamp: string; readonly reason?: string }[];
}
export interface PeopleActivity {
  readonly id: string; readonly kind: 'member' | 'department' | 'allocation' | 'availability' | 'timesheet';
  readonly recordId: string; readonly actor: string; readonly timestamp: string; readonly message: string;
}
export const canPlanResources = (role?: DemoRole): boolean => role === 'administrator' || role === 'project-manager';
export type MemberInput = Pick<BusinessMember, 'name' | 'email' | 'jobTitle' | 'departmentId' | 'weeklyCapacity' | 'availability' | 'skills' | 'profile'>;
export type DepartmentInput = Pick<Department, 'name' | 'label' | 'description' | 'leadId' | 'parentId'>;
export type PeopleCommand =
  | { type: 'people-member-save'; id?: string; input: MemberInput }
  | { type: 'people-member-state'; id: string; active: boolean }
  | { type: 'people-department-save'; id?: string; input: DepartmentInput }
  | { type: 'people-department-state'; id: string; archived: boolean }
  | { type: 'people-allocation-save'; id?: string; input: Omit<ResourceAllocation, 'id'> }
  | { type: 'people-availability-save'; id?: string; input: Omit<AvailabilityAdjustment, 'id'> }
  | { type: 'people-member-delete'; id: string }
  | { type: 'people-department-delete'; id: string }
  | { type: 'people-allocation-delete'; id: string }
  | { type: 'people-availability-delete'; id: string }
  | { type: 'people-sheet-open'; memberId: string; day: string }
  | { type: 'people-entry-save'; id: string; entryId?: string; input: Omit<TimeEntry, 'id'> }
  | { type: 'people-entry-delete'; id: string; entryId: string }
  | { type: 'people-sheet-state'; id: string; status: 'submitted' | 'approved' | 'rejected'; reason?: string };
