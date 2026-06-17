import {
  Radar,
  RadarChart as RechartsRadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { DIMENSIONS, type EvaluationDimension } from '../../../shared/types';

interface RadarChartProps {
  data: { dimension: EvaluationDimension; score: number; fullMark?: number }[];
  size?: number;
}

export function RadarChart({ data, size = 300 }: RadarChartProps) {
  const chartData = data.map((item) => {
    const dimInfo = DIMENSIONS.find((d) => d.key === item.dimension);
    return {
      dimension: dimInfo?.name || item.dimension,
      score: item.score,
      fullMark: item.fullMark || 100,
      color: dimInfo?.color || '#3B82F6',
    };
  });

  return (
    <div style={{ width: '100%', height: size }}>
      <ResponsiveContainer width="100%" height="100%">
        <RechartsRadarChart data={chartData} cx="50%" cy="50%" outerRadius="70%">
          <PolarGrid stroke="#e5e7eb" />
          <PolarAngleAxis
            dataKey="dimension"
            tick={{
              fill: '#374151',
              fontSize: 12,
              fontWeight: 500,
            }}
          />
          <PolarRadiusAxis
            angle={90}
            domain={[0, 100]}
            tick={{
              fill: '#9ca3af',
              fontSize: 10,
            }}
            axisLine={false}
            tickCount={5}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#fff',
              border: '1px solid #e5e7eb',
              borderRadius: '8px',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
            }}
            formatter={(value: number) => [`${value}分`, '得分']}
          />
          <Radar
            name="综合素质"
            dataKey="score"
            stroke="#2563EB"
            fill="#3B82F6"
            fillOpacity={0.3}
            strokeWidth={2}
          />
        </RechartsRadarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default RadarChart;
