'use client';

import { useState } from 'react';
import Card from '@/components/ui/Card';
import FormInput from '@/components/ui/FormInput';

export default function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('');

    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });

    if (!response.ok) {
      const data = await response.json();
      setMessage(data.error ?? 'Registration failed.');
      return;
    }

    setMessage('Account created. Please log in.');
  }

  return (
    <Card className="mx-auto max-w-md p-8">
      <h1 className="text-2xl font-semibold">Register</h1>
      <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
        <FormInput label="Name" value={name} onChange={setName} />
        <FormInput label="Email" type="email" value={email} onChange={setEmail} required />
        <FormInput label="Password" type="password" value={password} onChange={setPassword} required />
        {message ? <p className="text-sm text-emerald-400">{message}</p> : null}
        <button className="w-full rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold" type="submit">
          Create account
        </button>
      </form>
    </Card>
  );
}
