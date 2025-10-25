

import React from "react";
import { redirect } from "next/navigation";
import { getSettings } from "@/actions/settings";
import { getAdminSession } from "@/actions/auth";
import { getRoles } from "@/actions/roles";
import { UserProvider } from "@/contexts/user-context";
import ManagementClientLayout from "./layout-client";


export default async function ManagementDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [settings, currentUser, roles] = await Promise.all([
      getSettings(), 
      getAdminSession(), 
      getRoles()
  ]);
  
  if (!currentUser) {
    redirect('/');
  }
  
  // Ensure only users with a 'Direksi' reviewer role can access this portal
  if (currentUser.reviewerRole !== 'Direksi') {
    redirect('/dashboard');
  }

  const currentUserRole = roles.find(r => r.name === currentUser.role) || null;

  return (
    <UserProvider user={currentUser}>
      <ManagementClientLayout
        settings={settings}
        user={currentUser}
        role={currentUserRole}
      >
        {children}
      </ManagementClientLayout>
    </UserProvider>
  );
}
