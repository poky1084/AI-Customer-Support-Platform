'use client';

import { useEffect, useRef, useState } from 'react';
import { IconFile, IconTrash, IconUpload } from '@/components/ui/icons';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { api } from '@/lib/api';
import type { Document } from '@/lib/types';

export default function KnowledgeBasePage() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadDocuments();
    const interval = setInterval(loadDocuments, 5000);
    return () => clearInterval(interval);
  }, []);

  async function loadDocuments() {
    try {
      const data = await api.get<Document[]>('/knowledge-base');
      setDocuments(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      await api.upload('/knowledge-base/upload', file);
      await loadDocuments();
    } catch (err) {
      console.error(err);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this document?')) return;
    await api.delete(`/knowledge-base/${id}`);
    loadDocuments();
  }

  function formatSize(bytes: number) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  return (
    <DashboardLayout>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Knowledge Base</h1>
          <p className="text-slate-500">Upload PDF or DOCX files for AI-powered answers</p>
        </div>
        <div>
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={handleUpload}
            className="hidden"
          />
          <Button onClick={() => fileRef.current?.click()} disabled={uploading}>
            <IconUpload className="mr-2 h-4 w-4" />
            {uploading ? 'Uploading...' : 'Upload Document'}
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="text-slate-500">Loading documents...</div>
      ) : documents.length === 0 ? (
        <Card className="text-center py-12">
          <IconFile className="mx-auto h-12 w-12 text-slate-300" />
          <p className="mt-4 text-slate-500">No documents uploaded yet</p>
          <p className="mt-1 text-sm text-slate-400">
            Upload PDF or DOCX files to power the AI chatbot
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {documents.map((doc) => (
            <Card key={doc.id} className="flex items-center justify-between !p-4">
              <div className="flex items-center gap-4">
                <div className="rounded-lg bg-brand-50 p-3">
                  <IconFile className="h-5 w-5 text-brand-600" />
                </div>
                <div>
                  <p className="font-medium">{doc.filename}</p>
                  <p className="text-xs text-slate-500">
                    {formatSize(doc.size)} · {doc._count?.chunks ?? 0} chunks ·{' '}
                    {doc.uploadedBy.name}
                  </p>
                  {doc.errorMessage && (
                    <p className="text-xs text-red-500">{doc.errorMessage}</p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Badge status={doc.status} />
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleDelete(doc.id)}
                >
                  <IconTrash className="h-4 w-4 text-red-500" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
