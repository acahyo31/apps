
'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { ProjectStats } from './page';
import { Users, UserCheck, UserX, UserRoundSearch, Briefcase } from 'lucide-react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { ScrollArea } from '@/components/ui/scroll-area';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export default function ManagementDashboardClient({ projectStats }: { projectStats: ProjectStats[] }) {

  return (
    <div className="space-y-6">
        <Accordion type="single" collapsible className="w-full space-y-4" defaultValue={projectStats.length > 0 ? projectStats[0].site.id : undefined}>
            {projectStats.length > 0 ? (
                projectStats.map(({ site, stats }) => (
                     <Card key={site.id}>
                        <AccordionItem value={site.id} className="border-b-0">
                           <AccordionTrigger className="p-6 hover:no-underline">
                                <div className="flex items-center gap-4 text-left">
                                     <div className="bg-muted p-3 rounded-lg">
                                        <Briefcase className="h-6 w-6 text-muted-foreground" />
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-bold">{site.name}</h3>
                                        <p className="text-sm text-muted-foreground">{(stats.active + stats.separated + stats.pending)} Total Karyawan</p>
                                    </div>
                                </div>
                            </AccordionTrigger>
                            <AccordionContent>
                               <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 p-6 pt-0">
                                  <Card>
                                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                          <CardTitle className="text-sm font-medium">Karyawan Aktif</CardTitle>
                                          <UserCheck className="h-4 w-4 text-muted-foreground" />
                                      </CardHeader>
                                      <CardContent>
                                          <div className="text-2xl font-bold">{stats.active}</div>
                                      </CardContent>
                                  </Card>
                                   <Card>
                                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                          <CardTitle className="text-sm font-medium">Karyawan Resign/PHK</CardTitle>
                                          <UserX className="h-4 w-4 text-muted-foreground" />
                                      </CardHeader>
                                      <CardContent>
                                          <div className="text-2xl font-bold">{stats.separated}</div>
                                      </CardContent>
                                  </Card>
                                  <Card>
                                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                          <CardTitle className="text-sm font-medium">Karyawan Pending</CardTitle>
                                          <UserRoundSearch className="h-4 w-4 text-muted-foreground" />
                                      </CardHeader>
                                      <CardContent>
                                          <div className="text-2xl font-bold">{stats.pending}</div>
                                      </CardContent>
                                  </Card>
                               </div>
                            </AccordionContent>
                        </AccordionItem>
                     </Card>
                ))
            ) : (
                <Card>
                    <CardHeader>
                        <CardTitle>Tidak Ada Data Proyek</CardTitle>
                        <CardDescription>Tidak ada data statistik proyek yang dapat ditampilkan untuk Anda saat ini.</CardDescription>
                    </CardHeader>
                </Card>
            )}
        </Accordion>
    </div>
  );
}
