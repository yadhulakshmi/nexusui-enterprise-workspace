import { DateRange, daysBetween, EnterpriseData, ResourceAllocation } from './enterprise-data.model';

export function allocationHoursInWindow(allocation: Pick<ResourceAllocation, 'dates' | 'hours'>, window: DateRange): number {
  const { start, end } = allocation.dates;
  if (window.start > window.end) { return 0; }
  const overlap = daysBetween(start > window.start ? start : window.start, end < window.end ? end : window.end) + 1;
  return overlap > 0 && end >= start ? allocation.hours * overlap / (daysBetween(start, end) + 1) : 0;
}

export function effectiveCapacity(data: EnterpriseData, memberId: string, window: DateRange) {
  const member = data.members.find(item => item.id === memberId && item.active);
  const days = Math.max(0, daysBetween(window.start, window.end) + 1);
  const nominal = member && Number.isFinite(member.weeklyCapacity) ? member.weeklyCapacity / 7 * days : null;
  const adjustments = (data.availabilityAdjustments ?? []).filter(item => item.memberId === memberId);
  const effective = nominal === null ? null : Math.max(0, adjustments.reduce((sum, item) => {
    const overlap = Math.max(0, daysBetween(item.start > window.start ? item.start : window.start,
      item.end < window.end ? item.end : window.end) + 1);
    return sum + overlap * (item.dailyHours - member!.weeklyCapacity / 7);
  }, nominal));
  return { nominal, effective };
}

export function capacityInWindow(data: EnterpriseData, memberId: string, window: DateRange) {
  const { nominal, effective } = effectiveCapacity(data, memberId, window);
  const projects = new Set(data.projects.filter(item => !item.archived).map(item => item.id));
  const rows = data.allocations.filter(item => item.memberId === memberId && projects.has(item.projectId));
  const allocated = rows.reduce((sum, row) => sum + allocationHoursInWindow(row, window), 0);
  const overlapping = rows.filter(row => allocationHoursInWindow(row, window) > 0);
  return { nominal, effective, allocated,
    remaining: effective === null ? null : Math.max(0, effective - allocated),
    over: effective === null ? null : Math.max(0, allocated - effective),
    utilization: effective ? 100 * allocated / effective : null,
    conflict: overlapping.some((row, index) => overlapping.slice(index + 1).some(other =>
      row.dates.start <= other.dates.end && other.dates.start <= row.dates.end)),
    tasks: data.tasks.filter(item => item.assigneeId === memberId && !item.archived && projects.has(item.projectId) && item.status !== 'completed').length };
}
