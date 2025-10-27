
import { redirect } from 'next/navigation';

export default async function PerformancePage() {
    // This page is obsolete and has been replaced by the Management Dashboard.
    // Redirecting to a more relevant page.
    redirect('/management-dashboard');
}
