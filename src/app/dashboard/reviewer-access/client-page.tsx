

'use client';

import { useState, useTransition, useMemo } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useToast } from '@/hooks/use-toast';
import { updateUser } from '@/actions/users';
import type { User } from '@/lib/types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function ReviewerAccessClientPage({ initialUsers }: { initialUsers: User[] }) {
  const [users, setUsers] = useState(initialUsers);
  const [searchTerm, setSearchTerm] = useState('');
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();

  const filteredUsers = useMemo(() => {
    return users.filter(user =>
      user.name.toLowerCase().includes(searchTerm.toLowerCase()) && 
      !['Administrator'].includes(user.role) // Exclude roles that shouldn't be reviewers
    );
  }, [users, searchTerm]);

  const handleRoleChange = (userId: string, role: User['reviewerRole']) => {
    const originalUsers = [...users];
    
    // Optimistically update UI
    setUsers(prev =>
      prev.map(u => (u.id === userId ? { ...u, reviewerRole: role } : u))
    );

    startTransition(async () => {
      try {
        await updateUser(userId, { reviewerRole: role || null });
        toast({
          title: 'Sukses!',
          description: `Peran penilai untuk pengguna telah diperbarui.`,
        });
      } catch (error) {
        // Revert UI on error
        setUsers(originalUsers);
        toast({
          variant: 'destructive',
          title: 'Error',
          description: `Gagal memperbarui peran penilai.`,
        });
      }
    });
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
          <div>
            <CardTitle>Hak Akses Penilai Kinerja</CardTitle>
            <CardDescription>
              Tentukan siapa saja yang dapat memberikan penilaian kinerja dan atur tingkatan mereka.
            </CardDescription>
          </div>
          <Input
            placeholder="Cari pengguna..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="max-w-sm"
          />
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nama Pengguna</TableHead>
              <TableHead>Peran Sistem</TableHead>
              <TableHead>Peran Penilai</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredUsers.length > 0 ? (
              filteredUsers.map(user => (
                <TableRow key={user.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-9 w-9">
                        <AvatarImage src={user.avatar} alt={user.name} />
                        <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{user.name}</p>
                        <p className="text-sm text-muted-foreground">{user.email}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{user.role}</TableCell>
                  <TableCell className="w-[200px]">
                    <Select
                      value={user.reviewerRole || 'none'}
                      onValueChange={(value) => handleRoleChange(user.id, value === 'none' ? undefined : (value as User['reviewerRole']))}
                      disabled={isPending}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Pilih peran..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Bukan Penilai</SelectItem>
                        <SelectItem value="Team Leader">Team Leader</SelectItem>
                        <SelectItem value="Manager">Manager</SelectItem>
                        <SelectItem value="Direksi">Direksi</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={3} className="h-24 text-center">
                  Tidak ada pengguna ditemukan.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
