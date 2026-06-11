'use client';

import { FormEvent, useEffect, useState } from 'react';
import { IconCopy, IconUserMinus } from '@/components/ui/icons';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/context/auth-context';
import { api } from '@/lib/api';
import type { Team, TeamRole } from '@/lib/types';

interface Invite {
  id: string;
  email: string;
  role: TeamRole;
  token: string;
  expiresAt: string;
}

export default function TeamPage() {
  const { isAdmin } = useAuth();
  const [team, setTeam] = useState<Team | null>(null);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [loading, setLoading] = useState(true);
  const [inviteUrl, setInviteUrl] = useState('');

  useEffect(() => {
    loadTeam();
    if (isAdmin) loadInvites();
  }, [isAdmin]);

  async function loadTeam() {
    try {
      const data = await api.get<Team>('/teams/current');
      setTeam(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function loadInvites() {
    const data = await api.get<Invite[]>('/teams/invites');
    setInvites(data);
  }

  async function handleInvite(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const res = await api.post<{ inviteUrl: string }>('/teams/invites', {
      email: form.get('email'),
      role: form.get('role'),
    });
    setInviteUrl(res.inviteUrl);
    loadInvites();
    e.currentTarget.reset();
  }

  async function removeMember(memberId: string) {
    if (!confirm('Remove this team member?')) return;
    await api.delete(`/teams/members/${memberId}`);
    loadTeam();
  }

  async function updateRole(memberId: string, role: TeamRole) {
    await api.patch(`/teams/members/${memberId}/role`, { role });
    loadTeam();
  }

  if (!isAdmin) {
    return (
      <DashboardLayout>
        <div className="text-slate-500">Admin access required to manage team.</div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Team Management</h1>
        <p className="text-slate-500">{team?.name ?? 'Loading...'}</p>
      </div>

      {loading ? (
        <div className="text-slate-500">Loading team...</div>
      ) : (
        <>
          <Card className="mb-6">
            <h2 className="mb-4 font-semibold">Invite Member</h2>
            <form onSubmit={handleInvite} className="flex flex-wrap gap-3">
              <Input name="email" type="email" required placeholder="email@company.com" className="flex-1 min-w-[200px]" />
              <select
                name="role"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                defaultValue="AGENT"
              >
                <option value="AGENT">Agent</option>
                <option value="ADMIN">Admin</option>
              </select>
              <Button type="submit">Send Invite</Button>
            </form>
            {inviteUrl && (
              <div className="mt-3 flex items-center gap-2 rounded-lg bg-green-50 p-3 text-sm">
                <span className="flex-1 truncate">Invite link: {inviteUrl}</span>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => navigator.clipboard.writeText(`${window.location.origin}${inviteUrl}`)}
                >
                  <IconCopy className="h-4 w-4" />
                </Button>
              </div>
            )}
          </Card>

          <Card className="mb-6">
            <h2 className="mb-4 font-semibold">Members ({team?.members.length ?? 0})</h2>
            <div className="space-y-2">
              {team?.members.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center justify-between rounded-lg border border-slate-100 p-3"
                >
                  <div>
                    <p className="font-medium">{member.user.name}</p>
                    <p className="text-xs text-slate-500">{member.user.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={member.role}
                      onChange={(e) => updateRole(member.id, e.target.value as TeamRole)}
                      className="rounded-lg border border-slate-300 px-2 py-1 text-sm"
                    >
                      <option value="AGENT">Agent</option>
                      <option value="ADMIN">Admin</option>
                    </select>
                    <Button size="sm" variant="ghost" onClick={() => removeMember(member.id)}>
                      <IconUserMinus className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {invites.length > 0 && (
            <Card>
              <h2 className="mb-4 font-semibold">Pending Invites</h2>
              <div className="space-y-2">
                {invites.map((invite) => (
                  <div
                    key={invite.id}
                    className="flex items-center justify-between rounded-lg border border-slate-100 p-3 text-sm"
                  >
                    <span>{invite.email}</span>
                    <Badge status={invite.role} />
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
