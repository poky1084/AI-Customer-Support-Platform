'use client';

import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Card } from '@/components/ui/card';
import { SimpleBarChart, SimpleLineChart } from '@/components/ui/simple-charts';
import { useAuth } from '@/context/auth-context';
import { api } from '@/lib/api';
import type { DashboardAnalytics } from '@/lib/types';

export default function AnalyticsPage() {
  const { isAdmin } = useAuth();
  const [data, setData] = useState<DashboardAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<DashboardAnalytics>('/analytics/dashboard')
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (!isAdmin) {
    return (
      <DashboardLayout>
        <div className="text-slate-500">Admin access required to view analytics.</div>
      </DashboardLayout>
    );
  }

  const ticketChartData = data
    ? Object.entries(data.ticketsByStatus).map(([status, count]) => ({
        label: status.replace('_', ' '),
        value: count,
      }))
    : [];

  const messageChartData = data
    ? data.messagesLast7Days.map((d) => ({
        label: new Date(d.date).toLocaleDateString('en', { weekday: 'short' }),
        value: d.count,
      }))
    : [];

  return (
    <DashboardLayout>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Analytics</h1>
        <p className="text-slate-500">Support platform metrics and trends</p>
      </div>

      {loading ? (
        <div className="text-slate-500">Loading analytics...</div>
      ) : data ? (
        <>
          <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Conversations', value: data.summary.conversations },
              { label: 'Tickets', value: data.summary.tickets },
              { label: 'Documents', value: data.summary.documents },
              { label: 'Team Members', value: data.summary.members },
            ].map((stat) => (
              <Card key={stat.label}>
                <p className="text-sm text-slate-500">{stat.label}</p>
                <p className="mt-1 text-3xl font-bold">{stat.value}</p>
              </Card>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <h2 className="mb-4 font-semibold">Messages (Last 7 Days)</h2>
              <SimpleLineChart data={messageChartData} />
            </Card>

            <Card>
              <h2 className="mb-4 font-semibold">Tickets by Status</h2>
              <SimpleBarChart data={ticketChartData} />
            </Card>
          </div>
        </>
      ) : (
        <div className="text-slate-500">No analytics data available</div>
      )}
    </DashboardLayout>
  );
}
