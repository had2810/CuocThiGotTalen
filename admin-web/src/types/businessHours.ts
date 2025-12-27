export interface DaySchedule {
  dayOfWeek: number; // 1 = Thứ 2, 2 = Thứ 3, ..., 7 = Chủ nhật
  dayName: string;
  isActive: boolean; // true = làm việc, false = nghỉ
}

export interface BusinessHours {
  id?: string;
  _id?: string;
  weekStartDate: string; // Date string
  weekEndDate: string; // Date string
  schedule: DaySchedule[];
  isCurrentWeek?: boolean;
  note?: string;
  createdAt?: string;
  updatedAt?: string;
}
