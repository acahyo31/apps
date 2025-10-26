
'use client';

import { useState, useMemo, useTransition, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import type { Employee, KpiDefinition, User, PerformanceReview } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { submitPerformanceReview } from '@/actions/performance';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { format, subMonths } from 'date-fns';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { Progress } from '@/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';

const getPerformanceSummary = (score: number) => {
  if (score >= 9) return { level: 'Memuaskan', description: 'Kinerja luar biasa, jauh melampaui ekspektasi.' };
  if (score >= 6) return { level: 'Sangat Baik', description: 'Kinerja secara konsisten melampaui ekspektasi.' };
  if (score >= 3) return { level: 'Baik', description: 'Kinerja memenuhi ekspektasi. Terkadang ada ruang untuk perbaikan.' };
  return { level: 'Buruk', description: 'Kinerja di bawah ekspektasi. Perlu perhatian dan perbaikan segera.' };
};

export default function TeamReviewClientPage({
  reviewer,
  teamMembers,
  kpiDefinitions,
  existingReviews,
}: {
  reviewer: User;
  teamMembers: Employee[];
  kpiDefinitions: KpiDefinition[];
  existingReviews: PerformanceReview[];
}) {
  const [selectedMemberId, setSelectedMemberId] = useState('');
  
  const thisMonthPeriod = format(new Date(), 'yyyy-MM');
  const lastMonthPeriod = format(subMonths(new Date(), 1), 'yyyy-MM');
  const [period, setPeriod] = useState(thisMonthPeriod);

  const [scores, setScores] = useState<Record<string, number>>({});
  const [comments, setComments] = useState('');
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();
  const router = useRouter();
  const [currentReview, setCurrentReview] = useState<PerformanceReview | null>(null);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const selectedMember = useMemo(() => teamMembers.find(m => m.id === selectedMemberId), [teamMembers, selectedMemberId]);
  
  const relevantKpis = useMemo(() => {
    if (!reviewer.reviewerRole) return [];
    
    const role = reviewer.reviewerRole;
    return kpiDefinitions.filter(kpi => kpi.roles?.includes(role));
  }, [kpiDefinitions, reviewer.reviewerRole]);

  useEffect(() => {
    if (selectedMemberId && period) {
        const reviewForPeriod = existingReviews.find(r => 
            r.revieweeId === selectedMemberId && 
            r.period === period &&
            r.reviewerId === reviewer.id
        );
        
        if (reviewForPeriod) {
            setCurrentReview(reviewForPeriod);
            setScores(reviewForPeriod.scores || {});
            setComments(reviewForPeriod.comments || '');
        } else {
            setCurrentReview(null);
            const initialScores: Record<string, number> = {};
            relevantKpis.forEach(kpi => {
                initialScores[kpi.id] = 1;
            });
            setScores(initialScores);
            setComments('');
        }
    } else {
        setCurrentReview(null);
        setScores({});
        setComments('');
    }
  }, [selectedMemberId, period, reviewer.id, relevantKpis, existingReviews]);

  const { overallScore, chartData, reviewHistory, summary } = useMemo(() => {
    if (!selectedMemberId) return { overallScore: 0, chartData: [], reviewHistory: [], summary: null };

    const employeeReviews = existingReviews.filter(r => r.revieweeId === selectedMemberId);
    
    if (employeeReviews.length === 0) return { overallScore: 0, chartData: [], reviewHistory: [], summary: null };

    const totalWeight = kpiDefinitions.reduce((sum, kpi) => sum + kpi.weight, 0);

    const aggregatedScores: Record<string, { totalScore: number, count: number, weight: number }> = {};

    kpiDefinitions.forEach(kpi => {
        aggregatedScores[kpi.name] = { totalScore: 0, count: 0, weight: kpi.weight };
    });

    employeeReviews.forEach(review => {
        Object.keys(review.scores).forEach(kpiId => {
            const kpiDef = kpiDefinitions.find(k => k.id === kpiId);
            if (kpiDef && aggregatedScores[kpiDef.name]) {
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
  }, [selectedMemberId, existingReviews, kpiDefinitions]);

  const handleScoreChange = (kpiId: string, value: string) => {
    let numValue = parseInt(value, 10);
    if (isNaN(numValue)) {
        numValue = 0;
    }
    // Clamp value between 1 and 10
    const score = Math.max(1, Math.min(10, numValue));
    setScores(prev => ({ ...prev, [kpiId]: score }));
  };

  const handleSubmit = () => {
    if (!selectedMember) {
      toast({ variant: 'destructive', title: 'Error', description: 'Pilih anggota tim terlebih dahulu.' });
      return;
    }
    
    if (relevantKpis.some(kpi => !scores[kpi.id])) {
        toast({ variant: 'destructive', title: 'Error', description: 'Mohon berikan nilai untuk semua KPI yang relevan.' });
        return;
    }
    
    const totalWeight = relevantKpis.reduce((sum, kpi) => sum + kpi.weight, 0);
    const overallScoreForThisReview = relevantKpis.reduce((sum, kpi) => {
        return sum + ((scores[kpi.id] || 0) * kpi.weight);
    }, 0) / (totalWeight || 1);

    startTransition(async () => {
      try {
        await submitPerformanceReview({
          revieweeId: selectedMember.id,
          reviewerId: reviewer.id,
          reviewerName: reviewer.name,
          reviewerRole: reviewer.reviewerRole!,
          period,
          scores,
          overallScore: overallScoreForThisReview,
          comments,
        });

        toast({ title: 'Sukses!', description: 'Penilaian kinerja berhasil dikirim.' });
        router.refresh();

      } catch (error) {
        toast({ variant: 'destructive', title: 'Error', description: 'Gagal mengirim penilaian.' });
      }
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-1">
        <Card>
          <CardHeader>
            <CardTitle>Penilaian Kinerja Tim</CardTitle>
            <CardDescription>
              Anda menilai sebagai: <span className="font-bold">{reviewer.reviewerRole}</span>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
             <div className="space-y-2">
              <Label>Periode Penilaian</Label>
               <Select value={period} onValueChange={setPeriod}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                      <SelectItem value={thisMonthPeriod}>{isClient ? `Periode Ini (${format(new Date(), 'MMMM yyyy')})` : '...'}</SelectItem>
                      <SelectItem value={lastMonthPeriod}>{isClient ? `Periode Lalu (${format(subMonths(new Date(), 1), 'MMMM yyyy')})` : '...'}</SelectItem>
                  </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Pilih Anggota Tim</Label>
              <Select value={selectedMemberId} onValueChange={setSelectedMemberId}>
                <SelectTrigger><SelectValue placeholder="Pilih karyawan..." /></SelectTrigger>
                <SelectContent>
                  {teamMembers.map(member => (
                    <SelectItem key={member.id} value={member.id}>{member.name}</SelectItem>
                  ))}
                   {teamMembers.length === 0 && <p className="p-2 text-sm text-muted-foreground">Tidak ada anggota tim.</p>}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>
        {currentReview && (
            <Alert className="mt-4">
                <AlertTitle>Penilaian Sudah Ada</AlertTitle>
                <AlertDescription>
                    Anda sudah memberikan penilaian untuk karyawan ini pada periode {period}. Mengirim lagi akan menimpa data sebelumnya.
                </AlertDescription>
            </Alert>
        )}
      </div>

      <div className="lg:col-span-2 space-y-6">
        {selectedMember ? (
          <>
            <Card>
              <CardHeader>
                <CardTitle>Formulir Penilaian: {selectedMember.name}</CardTitle>
                <CardDescription>Jabatan: {selectedMember.positions?.join(', ')}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-8">
                {relevantKpis.length > 0 ? relevantKpis.map(kpi => (
                  <div key={kpi.id} className="space-y-3">
                    <div className="flex justify-between items-center">
                      <div>
                        <Label htmlFor={kpi.id}>{kpi.name}</Label>
                        <p className="text-xs text-muted-foreground">{kpi.description}</p>
                      </div>
                      <Input
                        id={kpi.id}
                        type="number"
                        min="1"
                        max="10"
                        value={scores[kpi.id] || ''}
                        onChange={(e) => handleScoreChange(kpi.id, e.target.value)}
                        className="w-20 text-center text-lg font-bold"
                      />
                    </div>
                  </div>
                )) : (
                  <p className="text-sm text-muted-foreground text-center py-4">Tidak ada indikator penilaian yang relevan untuk peran Anda.</p>
                )}
                 <div className="space-y-2">
                   <Label htmlFor="comments">Komentar & Catatan</Label>
                  <Textarea id="comments" value={comments} onChange={(e) => setComments(e.target.value)} placeholder="Berikan feedback konstruktif..." />
                </div>

                <div className="flex justify-end">
                  <Button onClick={handleSubmit} disabled={isPending}>
                    {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Kirim Penilaian
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Laporan Penilaian Kinerja</CardTitle>
                    <CardDescription>Ringkasan akumulasi kinerja untuk {selectedMember.name}.</CardDescription>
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
                </CardContent>
            </Card>
          </>
        ) : (
          <Card className="flex items-center justify-center h-full min-h-[400px]">
            <p className="text-center text-muted-foreground">Pilih anggota tim untuk memulai penilaian.</p>
          </Card>
        )}
      </div>
    </div>
  );
}

    