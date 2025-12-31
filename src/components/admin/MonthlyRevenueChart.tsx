'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { DollarSign } from 'lucide-react';

interface RevenueData {
  month: string;
  revenue: number;
  projected: number;
}

interface MonthlyRevenueChartProps {
  data?: RevenueData[];
}

// Default mock data for demo purposes
const DEFAULT_DATA: RevenueData[] = [
  { month: 'Jul', revenue: 4200, projected: 4500 },
  { month: 'Aug', revenue: 5100, projected: 5000 },
  { month: 'Sep', revenue: 4800, projected: 5200 },
  { month: 'Oct', revenue: 6300, projected: 5500 },
  { month: 'Nov', revenue: 5900, projected: 6000 },
  { month: 'Dec', revenue: 7200, projected: 6500 },
];

export function MonthlyRevenueChart({ data = DEFAULT_DATA }: MonthlyRevenueChartProps) {
  const totalRevenue = data.reduce((sum, item) => sum + item.revenue, 0);
  const avgRevenue = totalRevenue / data.length;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-primary" />
              Monthly Revenue
            </CardTitle>
            <CardDescription>
              Revenue trends over the last 6 months
            </CardDescription>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold">${totalRevenue.toLocaleString()}</div>
            <div className="text-sm text-muted-foreground">
              Avg: ${Math.round(avgRevenue).toLocaleString()}/mo
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis 
              dataKey="month" 
              className="text-xs"
            />
            <YAxis 
              className="text-xs"
              tickFormatter={(value) => `$${value / 1000}k`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'hsl(var(--card))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '6px',
              }}
              formatter={(value: number | undefined) => [`$${(value || 0).toLocaleString()}`, '']}
            />
            <Legend />
            <Bar 
              dataKey="revenue" 
              fill="hsl(var(--primary))" 
              name="Actual Revenue"
              radius={[4, 4, 0, 0]}
            />
            <Bar 
              dataKey="projected" 
              fill="hsl(var(--muted))" 
              name="Projected"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
