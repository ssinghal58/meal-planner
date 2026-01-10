export const MEAL_SECTIONS = [
  { id: 'breakfast', label: 'Breakfast', time: '10:30am' },
  { id: 'snacks_1', label: 'Snacks', time: '1pm' },
  { id: 'lunch', label: 'Lunch', time: '2:30pm' },
  { id: 'evening', label: 'Evening', dynamicEveningTime: true },
  { id: 'protein_powder', label: 'Protein powder', dynamicProteinPowderTime: true },
  { id: 'dinner', label: 'Dinner', time: '7:30pm' },
  { id: 'other', label: 'Other', time: '' },
];

export function parseTime(timeStr: string | null | undefined): number {
    if (!timeStr) return 9999; 
    const match = timeStr.toLowerCase().match(/(\d+)(?::(\d+))?\s*(am|pm)/);
    if (!match) return 9999;
    
    let [_, hStr, mStr, meridian] = match;
    let h = parseInt(hStr);
    const m = mStr ? parseInt(mStr) : 0;
    
    if (meridian === 'pm' && h !== 12) h += 12;
    if (meridian === 'am' && h === 12) h = 0;
    
    return h * 60 + m;
}
