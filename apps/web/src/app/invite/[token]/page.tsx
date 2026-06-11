'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useAuth } from '@/context/auth-context';
import { api } from '@/lib/api';

export default function InvitePage() {
  const { token } = useParams<{ token: string }>();
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace(`/login?redirect=/invite/${token}`);
    }
  }, [authLoading, user, router, token]);

  async function acceptInvite() {
    setStatus('loading');
    try {
      await api.post('/teams/invites/accept', { token });
      setStatus('success');
      setMessage('You have joined the team!');
      setTimeout(() => router.push('/dashboard'), 2000);
    } catch (err) {
      setStatus('error');
      setMessage(err instanceof Error ? err.message : 'Failed to accept invite');
    }
  }

  if (authLoading || !user) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-slate-500">Loading...</div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <Card className="w-full max-w-md text-center">
        <h1 className="text-xl font-bold">Team Invitation</h1>
        <p className="mt-2 text-sm text-slate-500">
          You&apos;ve been invited to join a support team as {user.email}
        </p>

        {status === 'success' ? (
          <p className="mt-4 text-green-600">{message}</p>
        ) : status === 'error' ? (
          <p className="mt-4 text-red-600">{message}</p>
        ) : (
          <Button className="mt-6" onClick={acceptInvite} disabled={status === 'loading'}>
            {status === 'loading' ? 'Accepting...' : 'Accept Invitation'}
          </Button>
        )}
      </Card>
    </div>
  );
}
