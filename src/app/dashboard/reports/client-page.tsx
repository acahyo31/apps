
'use client';

import { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import type { Employee, Site, PerformanceReview, KpiDefinition } from '@/lib/types';
import { Progress } from '@/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

const getPerformanceSummary = (score: number) => {
  if (score >= 9) return { level: 'Memuaskan', description: 'Kinerja luar biasa, jauh melampaui ekspektasi.' };
  if (score >= 6) return { level: 'Sangat Baik', description: 'Kinerja secara konsisten melampaui ekspektasi.' };
  if (score >= 3) return { level: 'Baik', description: 'Kinerja memenuhi ekspektasi. Terkadang ada ruang untuk perbaikan.' };
  return { level: 'Buruk', description: 'Kinerja di bawah ekspektasi. Perlu perhatian dan perbaikan segera.' };
};

export default function PerformanceReportClientPage({
  employees,
  sites,
  allReviews,
  kpiDefinitions
}: {
  employees: Employee[];
  sites: Site[];
  allReviews: PerformanceReview[];
  kpiDefinitions: KpiDefinition[];
}) {
  const [siteFilter, setSiteFilter] = useState('all');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => { setIsClient(true) }, []);

  const filteredEmployees = useMemo(() => {
    if (siteFilter === 'all') return [];
    return employees.filter(e => e.siteLocation === sites.find(s => s.id === siteFilter)?.name);
  }, [employees, siteFilter, sites]);

  const { overallScore, chartData, reviewHistory, summary } = useMemo(() => {
    if (!selectedEmployeeId) return { overallScore: 0, chartData: [], reviewHistory: [], summary: null };

    const employeeReviews = allReviews.filter(r => r.revieweeId === selectedEmployeeId);
    
    if (employeeReviews.length === 0) return { overallScore: 0, chartData: [], reviewHistory: [], summary: null };

    const totalWeight = kpiDefinitions.reduce((sum, kpi) => sum + kpi.weight, 0);

    const aggregatedScores: Record<string, { totalScore: number, count: number, weight: number }> = {};

    kpiDefinitions.forEach(kpi => {
        aggregatedScores[kpi.name] = { totalScore: 0, count: 0, weight: kpi.weight };
    });

    employeeReviews.forEach(review => {
        Object.keys(review.scores).forEach(kpiId => {
            const kpiDef = kpiDefinitions.find(k => k.id === kpiId);
            if (kpiDef) {
                aggregatedScores[kpiDef.name].totalScore += review.scores[kpiId];
                aggregatedScores[kpiDef.name].count++;
            }
        });
    });

    const calculatedChartData = Object.entries(aggregatedScores).map(([name, data]) => ({
        name,
        score: data.count > 0 ? data.totalScore / data.count : 0,
    }));
    
    const finalScore = Object.entries(aggregatedScores).reduce((sum, [_, data]) => {
        const avgScore = data.count > 0 ? data.totalScore / data.count : 0;
        return sum + (avgScore * data.weight);
    }, 0) / (totalWeight || 1);
    
    const finalScoreCapped = Math.min(finalScore, 10);

    return {
        overallScore: finalScoreCapped,
        chartData: calculatedChartData,
        reviewHistory: employeeReviews,
        summary: getPerformanceSummary(finalScoreCapped),
    };
  }, [selectedEmployeeId, allReviews, kpiDefinitions]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-1 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Laporan Penilaian Kinerja</CardTitle>
            <CardDescription>Pilih karyawan untuk melihat akumulasi hasil penilaian.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="siteFilter">Filter Proyek</Label>
              <Select value={siteFilter} onValueChange={setSiteFilter}>
                <SelectTrigger id="siteFilter"><SelectValue placeholder="Pilih Proyek" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Pilih Proyek...</SelectItem>
                  {sites.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="employee">Pilih Karyawan</Label>
              <Select onValueChange={setSelectedEmployeeId} value={selectedEmployeeId || ''} disabled={siteFilter === 'all'}>
                <SelectTrigger id="employee"><SelectValue placeholder="Pilih Karyawan" /></SelectTrigger>
                <SelectContent>
                  {filteredEmployees.map(emp => <SelectItem key={emp.id} value={emp.id}>{emp.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="lg:col-span-2 space-y-6">
        {selectedEmployeeId ? (
          <>
            <Card>
                <CardHeader>
                    <CardTitle>Ringkasan Kinerja: {employees.find(e => e.id === selectedEmployeeId)?.name}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                     <div className="text-center p-6 rounded-lg bg-muted">
                        <p className="text-sm text-muted-foreground">Skor Akhir (Akumulasi)</p>
                        <p className="text-6xl font-bold tracking-tighter">{overallScore.toFixed(1)}</p>
                        <Progress value={overallScore * 10} className="mt-2" />
                    </div>
                     {summary && (
                        <Card>
                            <CardHeader><CardTitle className="text-lg">{summary.level}</CardTitle></CardHeader>
                            <CardContent><p className="text-sm text-muted-foreground">{summary.description}</p></CardContent>
                        </Card>
                     )}
                </CardContent>
            </Card>
             <Card>
                <CardHeader><CardTitle>Rincian Skor Rata-rata per Indikator</CardTitle></CardHeader>
                <CardContent>
                     <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={chartData} layout="vertical" margin={{ left: 40, right: 30 }}>
                        <XAxis type="number" domain={[0, 10]} />
                        <YAxis type="category" dataKey="name" width={100} tickLine={false} axisLine={false} />
                        <Tooltip cursor={{ fill: 'hsl(var(--muted))' }} />
                        <Bar dataKey="score" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} barSize={20} />
                      </BarChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>
             <Card>
                <CardHeader><CardTitle>Riwayat Penilaian</CardTitle></CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader><TableRow><TableHead>Periode</TableHead><TableHead>Penilai</TableHead><TableHead>Peran</TableHead><TableHead className="text-right">Skor</TableHead></TableRow></TableHeader>
                        <TableBody>
                            {reviewHistory.length > 0 ? (
                                reviewHistory.map(review => (
                                    <TableRow key={review.id}>
                                        <TableCell><Badge variant="outline">{review.period}</Badge></TableCell>
                                        <TableCell>{review.reviewerName}</TableCell>
                                        <TableCell>{review.reviewerRole}</TableCell>
                                        <TableCell className="text-right font-bold">{review.overallScore.toFixed(1)}</TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow><TableCell colSpan={4} className="text-center h-24">Tidak ada riwayat.</TableCell></TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
          </>
        ) : (
          <Card className="flex items-center justify-center h-full min-h-[400px]">
            <div className="text-center text-muted-foreground">
              <p>Pilih karyawan untuk melihat hasil penilaian.</p>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

```
  </change>
  <change>
    <file>/src/app/dashboard/reports/page.tsx</file>
    <content><![CDATA[
import { getAdminSession } from '@/actions/auth';
import { redirect } from 'next/navigation';
import PerformanceReportClientPage from './client-page';
import { getEmployees } from '@/actions/employees';
import { getSites } from '@/actions/sites';
import { getReviewsForEmployee, getKpiDefinitions } from '@/actions/performance';
import type { PerformanceReview } from '@/lib/types';


export default async function ReportsPage() {
  const user = await getAdminSession();
  if (!user || (user.role !== 'Administrator' && user.role !== 'HR')) {
    redirect('/dashboard');
  }

  // Fetch all data required for reports
  const [employees, sites, kpiDefinitions] = await Promise.all([
    getEmployees(),
    getSites(),
    getKpiDefinitions()
  ]);
  
  // In a real app with many employees/reviews, you'd fetch reviews on-demand.
  // For now, we fetch all reviews for simplicity.
  const allReviewsPromises = employees.map(emp => getReviewsForEmployee(emp.id));
  const allReviewsArrays = await Promise.all(allReviewsPromises);
  const allReviews = allReviewsArrays.flat();


  return (
    <PerformanceReportClientPage
      employees={employees}
      sites={sites}
      allReviews={allReviews}
      kpiDefinitions={kpiDefinitions}
    />
  );
}

  