'use client';

import dynamic from 'next/dynamic';

const Transcribe = dynamic(() => import('./transcribe'), { ssr: false });

export default function Home() {
  return (
    <main className="flex flex-col min-h-screen p-6">
      <div className="flex flex-col gap-4 w-full max-w-full mx-auto flex-1">
        <Transcribe />
      </div>
    </main>
  );
}
