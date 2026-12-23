import Link from 'next/link';
import { Panel } from '@/components/ui/Panel';

export default function Missing(){
  return <Panel tone="library" label="404　//　Signal lost"><h1>File not found</h1><Link href="/">Return to station →</Link></Panel>;
}
