'use client';

import { useState } from 'react';
import type { AssetType } from '@prisma/client';
import FormInput from '@/components/ui/FormInput';

interface GenerateFormProps {
  type: AssetType;
}

export default function GenerateForm({ type }: GenerateFormProps) {
  const [prompt, setPrompt] = useState('');
  const [userId, setUserId] = useState('');
  const [projectId, setProjectId] = useState('');
  const [message, setMessage] = useState('');

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('');

    const response = await fetch('/api/jobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, type, userId, projectId: projectId || undefined }),
    });

    if (!response.ok) {
      const data = await response.json();
      setMessage(data.error ?? 'Failed to queue job.');
      return;
    }

    setPrompt('');
    setMessage('Job queued successfully.');
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <FormInput label="Prompt" value={prompt} onChange={setPrompt} multiline required />
      <FormInput label="User ID" value={userId} onChange={setUserId} required />
      <FormInput label="Project ID (optional)" value={projectId} onChange={setProjectId} />
      {message ? <p className="text-sm text-emerald-400">{message}</p> : null}
      <button className="rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold" type="submit">
        Queue {type.toLowerCase()} job
      </button>
    </form>
  );
}
