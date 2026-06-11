'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { IconBook, IconChat, IconTicket, IconUsers } from '@/components/ui/icons';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { api } from '@/lib/api';
import type { DashboardAnalytics } from '@/lib/types';

export default function DashboardPage() {
  const [data, setData] = useState<DashboardAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<DashboardAnalytics>('/analytics/dashboard')
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const stats = [
    { label: 'Conversations', value: data?.summary.conversations ?? 0, icon: IconChat, href: '/chat' },
    { label: 'Tickets', value: data?.summary.tickets ?? 0, icon: IconTicket, href: '/tickets' },
    { label: 'Documents', value: data?.summary.documents ?? 0, icon: IconBook, href: '/knowledge-base' },
    { label: 'Team Members', value: data?.summary.members ?? 0, icon: IconUsers, href: '/team' },
  ];

  return (
    <DashboardLayout>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-slate-500">Overview of your support platform</p>
      </div>

      {loading ? (
        <div className="text-slate-500">Loading dashboard...</div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat) => {
              const Icon = stat.icon;
              return (
                <Link key={stat.label} href={stat.href}>
                  <Card className="transition-shadow hover:shadow-md">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-slate-500">{stat.label}</p>
                        <p className="mt-1 text-3xl font-bold">{stat.value}</p>
                      </div>
                      <div className="rounded-lg bg-brand-50 p-3">
                        <Icon className="h-5 w-5 text-brand-600" />
                      </div>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>

          {data && data.recentTickets.length > 0 && (
            <Card className="mt-8">
              <h2 className="mb-4 text-lg font-semibold">Recent Tickets</h2>
              <div className="space-y-3">
                {data.recentTickets.map((ticket) => (
                  <div
                    key={ticket.id}
                    className="flex items-center justify-between rounded-lg border border-slate-100 p-3"
                  >
                    <div>
                      <p className="font-medium">{ticket.title}</p>
                      <p className="text-xs text-slate-500">
                        by {ticket.createdBy.name}
                      </p>
                    </div>
                    <Badge status={ticket.status} />
                  </div>
                ))}
              </div>
            </Card>
          )}
        </>
      )}
    </DashboardLayout>
  );
}
