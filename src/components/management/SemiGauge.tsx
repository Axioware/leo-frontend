import { Cell, Pie, PieChart } from 'recharts'

interface SemiGaugeProps {
  /** 0..1 fill. */
  fill: number
  color: string
  center: string
  label?: string
}

export function SemiGauge({ fill, color, center, label }: SemiGaugeProps) {
  const data = [{ v: Math.max(0.001, fill) }, { v: Math.max(0.001, 1 - fill) }]
  return (
    <div className="relative mx-auto h-[120px] w-[200px]" role="img" aria-label={label ?? center}>
      <PieChart width={200} height={120}>
        <Pie data={data} dataKey="v" startAngle={180} endAngle={0} cx={100} cy={105} innerRadius={70} outerRadius={92} stroke="none" isAnimationActive={false}>
          <Cell fill={color} />
          <Cell fill="rgba(255,255,255,0.08)" />
        </Pie>
      </PieChart>
      <div className="absolute inset-x-0 bottom-1 text-center font-numerals !text-[34px]" style={{ color }}>
        {center}
      </div>
    </div>
  )
}
