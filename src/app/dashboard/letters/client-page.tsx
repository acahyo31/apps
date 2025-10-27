
'use client';

import { useState, useMemo, useTransition } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { PlusCircle, Loader2, CalendarIcon, Upload, ExternalLink, QrCode, CheckCircle } from 'lucide-react';
import type { IncomingLetter, OutgoingLetter, Department, User, LetterCategory, LetterFunction } from '@/lib/types';
import { addIncomingLetter, generateOutgoingLetterNumber, markOutgoingLetterAsUsed } from '@/actions/letters';
import Image from 'next/image';
import { useRouter } from 'next/navigation';

export default function LettersClientPage({
  user,
  departments,
  initialIncomingLetters,
  initialOutgoingLetters,
}: {
  user: User;
  departments: Department[];
  initialIncomingLetters: IncomingLetter[];
  initialOutgoingLetters: OutgoingLetter[];
}) {
  const [isIncomingDialogOpen, setIsIncomingDialogOpen] = useState(false);
  const [isOutgoingDialogOpen, setIsOutgoingDialogOpen] = useState(false);
  const [isUseLetterDialogOpen, setIsUseLetterDialogOpen] = useState(false);
  const [selectedOutgoingLetter, setSelectedOutgoingLetter] = useState<OutgoingLetter | null>(null);

  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();
  const router = useRouter();

  const letterCategories: LetterCategory[] = ['Internal', 'Eksternal', 'Pemerintahan', 'Swasta', 'Lainnya'];
  const letterFunctions: LetterFunction[] = ['Undangan', 'Pemberitahuan', 'Permohonan', 'Perjanjian', 'Laporan', 'Lainnya'];
  
  // --- Incoming Letter Form ---
  const IncomingLetterForm = () => {
    const [dateReceived, setDateReceived] = useState<Date | undefined>(new Date());
    const [documentDataUri, setDocumentDataUri] = useState<string | null>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (e) => setDocumentDataUri(e.target?.result as string);
        reader.readAsDataURL(file);
      }
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const formData = new FormData(e.currentTarget);
      const data = Object.fromEntries(formData.entries());

      if (!dateReceived || !documentDataUri) {
        toast({ variant: 'destructive', title: 'Error', description: 'Tanggal dan dokumen wajib diisi.' });
        return;
      }

      startTransition(async () => {
        try {
          await addIncomingLetter({
            letterNumber: data.letterNumber as string,
            dateReceived,
            from: data.from as string,
            regarding: data.regarding as string,
            department: data.department as string,
            category: data.category as LetterCategory,
            function: data.function as LetterFunction,
            documentDataUri,
            createdBy: user.name,
          });
          toast({ title: 'Sukses', description: 'Surat masuk berhasil diarsipkan.' });
          setIsIncomingDialogOpen(false);
          router.refresh();
        } catch (error) {
          toast({ variant: 'destructive', title: 'Error', description: 'Gagal mengarsipkan surat masuk.' });
        }
      });
    };

    return (
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2"><Label htmlFor="letterNumber">Nomor Surat</Label><Input id="letterNumber" name="letterNumber" required /></div>
          <div className="space-y-2"><Label>Tanggal Diterima</Label><Popover><PopoverTrigger asChild><Button variant={'outline'} className={cn('w-full justify-start', !dateReceived && 'text-muted-foreground')}><CalendarIcon className="mr-2 h-4 w-4" />{dateReceived ? format(dateReceived, 'PPP') : <span>Pilih tanggal</span>}</Button></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={dateReceived} onSelect={setDateReceived} initialFocus /></PopoverContent></Popover></div>
          <div className="space-y-2"><Label htmlFor="from">Dari</Label><Input id="from" name="from" required /></div>
          <div className="space-y-2"><Label htmlFor="regarding">Perihal</Label><Input id="regarding" name="regarding" required /></div>
          <div className="space-y-2"><Label>Departemen</Label><Select name="department" required><SelectTrigger><SelectValue placeholder="Pilih departemen..." /></SelectTrigger><SelectContent>{departments.map(d => <SelectItem key={d.id} value={d.name}>{d.name}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-2"><Label>Kategori</Label><Select name="category" required><SelectTrigger><SelectValue placeholder="Pilih kategori..." /></SelectTrigger><SelectContent>{letterCategories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-2 md:col-span-2"><Label>Fungsi Surat</Label><Select name="function" required><SelectTrigger><SelectValue placeholder="Pilih fungsi..." /></SelectTrigger><SelectContent>{letterFunctions.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-2 md:col-span-2"><Label htmlFor="document">Dokumen Surat</Label><Input id="document" type="file" onChange={handleFileChange} required /></div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setIsIncomingDialogOpen(false)}>Batal</Button>
          <Button type="submit" disabled={isPending}>{isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Simpan</Button>
        </DialogFooter>
      </form>
    );
  };

  // --- Outgoing Letter Form ---
  const OutgoingLetterForm = () => {
    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const formData = new FormData(e.currentTarget);
      const data = Object.fromEntries(formData.entries());

      startTransition(async () => {
        try {
          await generateOutgoingLetterNumber({
            regarding: data.regarding as string,
            department: data.department as string,
            category: data.category as LetterCategory,
            function: data.function as LetterFunction,
            createdBy: user.name,
          });
          toast({ title: 'Sukses', description: 'Nomor surat keluar berhasil dibuat.' });
          setIsOutgoingDialogOpen(false);
          router.refresh();
        } catch (error) {
          toast({ variant: 'destructive', title: 'Error', description: 'Gagal membuat nomor surat.' });
        }
      });
    };

    return (
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2"><Label htmlFor="regarding">Perihal</Label><Input id="regarding" name="regarding" required /></div>
        <div className="space-y-2"><Label>Departemen</Label><Select name="department" required><SelectTrigger><SelectValue placeholder="Pilih departemen..." /></SelectTrigger><SelectContent>{departments.map(d => <SelectItem key={d.id} value={d.name}>{d.name}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-2"><Label>Kategori</Label><Select name="category" required><SelectTrigger><SelectValue placeholder="Pilih kategori..." /></SelectTrigger><SelectContent>{letterCategories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-2"><Label>Fungsi Surat</Label><Select name="function" required><SelectTrigger><SelectValue placeholder="Pilih fungsi..." /></SelectTrigger><SelectContent>{letterFunctions.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent></Select></div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setIsOutgoingDialogOpen(false)}>Batal</Button>
          <Button type="submit" disabled={isPending}>{isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Buat Nomor Surat</Button>
        </DialogFooter>
      </form>
    );
  };
  
  // --- Use Letter Form ---
  const UseLetterForm = () => {
    const [documentDataUri, setDocumentDataUri] = useState<string | null>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (e) => setDocumentDataUri(e.target?.result as string);
        reader.readAsDataURL(file);
      }
    };
    
    const handleSubmit = () => {
        if(!selectedOutgoingLetter || !documentDataUri) {
            toast({ variant: 'destructive', title: 'Error', description: 'Dokumen surat wajib diunggah.' });
            return;
        }

        startTransition(async () => {
            try {
                await markOutgoingLetterAsUsed(selectedOutgoingLetter.id, user.id, documentDataUri);
                toast({ title: 'Sukses', description: `Surat ${selectedOutgoingLetter.id} telah ditandai sebagai digunakan.` });
                setIsUseLetterDialogOpen(false);
                router.refresh();
            } catch(error) {
                toast({ variant: 'destructive', title: 'Error', description: 'Gagal menandai surat.' });
            }
        });
    }

    return (
        <div className="space-y-4">
            <p>Unggah dokumen surat final untuk nomor <span className="font-bold">{selectedOutgoingLetter?.id}</span>.</p>
            <div className="space-y-2"><Label htmlFor="finalDocument">Dokumen Final</Label><Input id="finalDocument" type="file" onChange={handleFileChange} required /></div>
            <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsUseLetterDialogOpen(false)}>Batal</Button>
                <Button onClick={handleSubmit} disabled={isPending || !documentDataUri}>{isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Tandai Digunakan</Button>
            </DialogFooter>
        </div>
    )
  }

  return (
    <Tabs defaultValue="outgoing" className="w-full">
      <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger value="outgoing">Surat Keluar</TabsTrigger>
        <TabsTrigger value="incoming">Surat Masuk</TabsTrigger>
      </TabsList>
      <TabsContent value="outgoing">
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <div>
                <CardTitle>Arsip Surat Keluar</CardTitle>
                <CardDescription>Buat dan kelola nomor surat keluar.</CardDescription>
              </div>
              <Dialog open={isOutgoingDialogOpen} onOpenChange={setIsOutgoingDialogOpen}>
                <DialogTrigger asChild><Button><PlusCircle className="mr-2 h-4 w-4" /> Buat Surat Keluar</Button></DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle>Buat Nomor Surat Keluar Baru</DialogTitle></DialogHeader>
                  <OutgoingLetterForm />
                </DialogContent>
              </Dialog>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader><TableRow><TableHead>Nomor Surat</TableHead><TableHead>Perihal</TableHead><TableHead>Status</TableHead><TableHead>QR Code</TableHead><TableHead>Dokumen</TableHead><TableHead className="text-right">Aksi</TableHead></TableRow></TableHeader>
              <TableBody>
                {initialOutgoingLetters.map(letter => (
                  <TableRow key={letter.id}>
                    <TableCell className="font-mono">{letter.id}</TableCell>
                    <TableCell>{letter.regarding}</TableCell>
                    <TableCell><Badge variant={letter.status === 'Used' ? 'default' : 'secondary'}>{letter.status}</Badge></TableCell>
                    <TableCell>{letter.qrCodeUrl && <Image src={letter.qrCodeUrl} alt={`QR for ${letter.id}`} width={60} height={60} />}</TableCell>
                    <TableCell>{letter.documentUrl ? <a href={letter.documentUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline flex items-center gap-1"><ExternalLink className="h-4 w-4" />Lihat</a> : '-'}</TableCell>
                    <TableCell className="text-right">{letter.status === 'Generated' && <Button size="sm" onClick={() => { setSelectedOutgoingLetter(letter); setIsUseLetterDialogOpen(true); }}><CheckCircle className="mr-2 h-4 w-4" /> Gunakan</Button>}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </TabsContent>
      <TabsContent value="incoming">
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <div>
                <CardTitle>Arsip Surat Masuk</CardTitle>
                <CardDescription>Kelola semua surat yang diterima.</CardDescription>
              </div>
              <Dialog open={isIncomingDialogOpen} onOpenChange={setIsIncomingDialogOpen}>
                <DialogTrigger asChild><Button><PlusCircle className="mr-2 h-4 w-4" /> Tambah Surat Masuk</Button></DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader><DialogTitle>Arsipkan Surat Masuk Baru</DialogTitle></DialogHeader>
                  <IncomingLetterForm />
                </DialogContent>
              </Dialog>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader><TableRow><TableHead>Nomor Surat</TableHead><TableHead>Tanggal Diterima</TableHead><TableHead>Dari</TableHead><TableHead>Perihal</TableHead><TableHead className="text-right">Dokumen</TableHead></TableRow></TableHeader>
              <TableBody>
                {initialIncomingLetters.map(letter => (
                  <TableRow key={letter.id}>
                    <TableCell className="font-mono">{letter.letterNumber}</TableCell>
                    <TableCell>{format(new Date(letter.dateReceived), 'PPP')}</TableCell>
                    <TableCell>{letter.from}</TableCell>
                    <TableCell>{letter.regarding}</TableCell>
                    <TableCell className="text-right"><a href={letter.documentUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline flex items-center justify-end gap-1"><ExternalLink className="h-4 w-4" />Lihat</a></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </TabsContent>
      
       <Dialog open={isUseLetterDialogOpen} onOpenChange={setIsUseLetterDialogOpen}>
          <DialogContent>
            <DialogHeader><DialogTitle>Gunakan Nomor Surat</DialogTitle></DialogHeader>
            <UseLetterForm />
          </DialogContent>
        </Dialog>
    </Tabs>
  );
}

    