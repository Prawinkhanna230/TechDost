'use client';

import dynamic from 'next/dynamic';

const AIInterview = dynamic(() => import('./interview'), { ssr: false });

export default function InterviewPage() {
  return (
    <main className="flex flex-col min-h-screen">
      <AIInterview />
    </main>
  );
}







