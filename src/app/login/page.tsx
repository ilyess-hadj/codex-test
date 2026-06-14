'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import Card from '@/components/ui/Card';
import FormInput from '@/components/ui/FormInput';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    const result = await signIn('credentials', {
      email,
      password,
      redirect: false,
    });

    if (result?.error) {
      setError('Invalid credentials.');
    } else {
      window.location.href = '/dashboard';
    }
  }

  return (
    <Card className="mx-auto max-w-md p-8">
      <h1 className="text-2xl font-semibold">Login</h1>
      <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
        <FormInput label="Email" type="email" value={email} onChange={setEmail} required />
        <FormInput label="Password" type="password" value={password} onChange={setPassword} required />
        {error ? <p className="text-sm text-rose-400">{error}</p> : null}
        <button className="w-full rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold" type="submit">
          Sign in
        </button>
      </form>
    </Card>
  );
}
