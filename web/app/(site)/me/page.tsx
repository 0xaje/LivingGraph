import type {Metadata} from 'next';
import {Workspace} from '@/components/profile/Workspace';

export const metadata: Metadata = {title: 'My workspace', robots: {index: false}};

export default function MePage() {
  return <div className="container-lg pt-12 sm:pt-16 pb-24"><Workspace /></div>;
}
