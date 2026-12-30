// Identify how often the viewer can earn this reward.
export function RewardFrequency({ daily }: { daily: boolean }) {
  const tone = daily ? 'bg-primary text-white' : 'border border-ink/30 bg-white text-ink';
  return <span className={'inline-flex rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ' + tone}>
    {daily ? 'Daily' : 'One-time'}
  </span>;
}
