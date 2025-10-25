
import { getAdminSession } from '@/actions/auth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { redirect } from 'next/navigation';

export default async function ManagementDashboardPage() {
    const user = await getAdminSession();
    if (!user) {
        redirect('/');
    }

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>Selamat Datang di Portal Manajemen, {user.name}</CardTitle>
                    <CardDescription>
                        Gunakan menu di samping untuk membuat laporan kerja atau memberikan penilaian kinerja kepada tim Anda.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <p>Portal ini dirancang untuk membantu Anda mengelola tugas-tugas manajerial dengan lebih efisien.</p>
                </CardContent>
            </Card>
        </div>
    );
}
