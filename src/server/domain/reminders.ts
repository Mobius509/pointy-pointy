// What a kid's daily reminder says — or nothing, when they're all done
// (a test reminder always says something).
export function reminderText({ left, streak, test = false }: { left: number; streak: { name: string; days: number } | null; test?: boolean }) {
  if (left === 0 && !test) return null;
  let body = left === 0 ? "You're all done today — nice work!" : `You have ${left} ${left === 1 ? "task" : "tasks"} left today.`;
  if (left > 0 && streak) body += ` Keep your ${streak.days}-day ${streak.name} streak going!`;
  return { title: test ? "Test reminder ⭐" : "Time to log your points! ⭐", body };
}
