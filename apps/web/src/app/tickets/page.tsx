'use client';

import { FormEvent, useEffect, useState } from 'react';
import { IconPlus } from '@/components/ui/icons';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';
import type { Ticket, TicketStatus } from '@/lib/types';

export default function TicketsPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    loadTickets();
  }, []);

  async function loadTickets() {
    try {
      const data = await api.get<Ticket[]>('/tickets');
      setTickets(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    await api.post('/tickets', {
      title: form.get('title'),
      description: form.get('description'),
    });
    setShowForm(false);
    loadTickets();
    e.currentTarget.reset();
  }

  async function updateStatus(id: string, status: TicketStatus) {
    await api.patch(`/tickets/${id}`, { status });
    loadTickets();
  }

  return (
    <DashboardLayout>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Tickets</h1>
          <p className="text-slate-500">Manage customer support tickets</p>
        </div>
        <Button onClick={() => setShowForm(!showForm)}>
          <IconPlus className="mr-2 h-4 w-4" />
          New Ticket
        </Button>
      </div>

      {showForm && (
        <Card className="mb-6">
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium">Title</label>
              <Input name="title" required placeholder="Issue title" />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Description</label>
              <textarea
                name="description"
                required
                rows={3}
                placeholder="Describe the issue..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>
            <div className="flex gap-2">
              <Button type="submit">Create Ticket</Button>
              <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      {loading ? (
        <div className="text-slate-500">Loading tickets...</div>
      ) : tickets.length === 0 ? (
        <Card className="py-12 text-center text-slate-500">No tickets yet</Card>
      ) : (
        <div className="space-y-3">
          {tickets.map((ticket) => (
            <Card key={ticket.id} className="!p-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-medium">{ticket.title}</h3>
                    <Badge status={ticket.status} />
                  </div>
                  <p className="mt-1 text-sm text-slate-600">{ticket.description}</p>
                  <p className="mt-2 text-xs text-slate-400">
                    Created by {ticket.createdBy.name} ·{' '}
                    {new Date(ticket.createdAt).toLocaleDateString()}
                    {ticket.assignee && ` · Assigned to ${ticket.assignee.name}`}
                  </p>
                </div>
                <select
                  value={ticket.status}
                  onChange={(e) => updateStatus(ticket.id, e.target.value as TicketStatus)}
                  className="rounded-lg border border-slate-300 px-2 py-1 text-sm"
                >
                  <option value="OPEN">Open</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="RESOLVED">Resolved</option>
                </select>
              </div>
            </Card>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
