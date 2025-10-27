
import { getSettings } from '@/actions/settings';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export default async function CatchAllPage({ params }: { params: { catchAll: string[] } }) {
  const path = `/dashboard/${params.catchAll.join('/')}`;
  
  const settings = await getSettings();
  const allMenus = settings.menuOrder || [];

  const disabledMenu = allMenus.find(menu => {
    // Construct the expected href from the menu id
    let href = `/dashboard/${menu.id.replace(/-/g, '/')}`;
    if (menu.id === 'candidate-data') href = '/dashboard/recruitment/candidates';
    if (menu.id === 'koperasi-limit') href = '/dashboard/finance/koperasi-limit';
    
    // Normalize path for comparison
    return path === href && menu.disabled;
  });

  if (!disabledMenu) {
    notFound();
  }

  return (
    <div className="flex items-center justify-center min-h-[70vh]">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <div className="mx-auto bg-destructive/10 p-3 rounded-full">
            <AlertTriangle className="h-8 w-8 text-destructive" />
          </div>
          <CardTitle className="mt-4">Halaman Dinonaktifkan</CardTitle>
          <CardDescription>
            Fitur atau halaman yang Anda coba akses saat ini sedang tidak tersedia.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {disabledMenu.disabledImage && (
            <div className="relative aspect-video w-full">
              <Image
                src={disabledMenu.disabledImage}
                alt="Fitur dinonaktifkan"
                fill
                className="object-contain rounded-md"
              />
            </div>
          )}
          {disabledMenu.disabledReason && (
            <p className="text-sm text-muted-foreground p-3 bg-muted rounded-md">
              <strong>Alasan:</strong> {disabledMenu.disabledReason}
            </p>
          )}
          <Button asChild>
            <Link href="/dashboard">Kembali ke Dasbor</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
