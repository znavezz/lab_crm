// scripts/fixtures.ts
// Common test scenarios and data combinations
// Uses Hasura GraphQL mutations instead of Prisma

import { hasuraQuery } from '../src/lib/hasura-client';
import { DataFactory } from './factories';

// Type definitions
type MemberRank = 'PROFESSOR' | 'PhD' | 'POSTDOC' | 'MSc' | 'BSc' | 'Mr' | 'Mrs';
type MemberStatus = 'ACTIVE' | 'ALUMNI' | 'INACTIVE';
type MemberRole = 'PI' | 'STUDENT' | 'LAB_MANAGER' | 'RESEARCHER' | 'ADVISOR' | 'INTERN' | 'CONTRACTOR' | 'GUEST' | 'ALUMNI' | 'OTHER';
type PresenceStatus = 'IN_LAB' | 'WORKING_FROM_HOME' | 'OUT';

interface Member {
  id: string;
  name: string;
  rank?: MemberRank;
  status?: MemberStatus;
  role?: MemberRole;
  scholarship?: number;
  joinedDate?: string;
}

interface Project {
  id: string;
  title: string;
  startDate?: string;
  endDate?: string;
}

interface Grant {
  id: string;
  name: string;
  budget: number;
}

export class TestFixtures {
  constructor(private factory: DataFactory) {}

  /**
   * Creates a comprehensive lab setup with realistic data
   */
  async createCompleteLabSetup() {
    const now = new Date();
    const currentYear = now.getFullYear();
    
    // ========== CREATE MEMBERS ==========
      const memberData = [
      // PI
      { name: 'Prof. Sarah Cohen', rank: 'PROFESSOR' as MemberRank, status: 'ACTIVE' as MemberStatus, role: 'PI' as MemberRole, joinedYear: currentYear - 12, scholarship: undefined },
      // Postdocs
      { name: 'Dr. Michael Levy', rank: 'POSTDOC' as MemberRank, status: 'ACTIVE' as MemberStatus, role: 'RESEARCHER' as MemberRole, joinedYear: currentYear - 2, scholarship: 50000 },
      { name: 'Dr. Yael Ben-David', rank: 'POSTDOC' as MemberRank, status: 'ACTIVE' as MemberStatus, role: 'RESEARCHER' as MemberRole, joinedYear: currentYear - 1, scholarship: 52000 },
      { name: 'Dr. Tomer Weiss', rank: 'POSTDOC' as MemberRank, status: 'ACTIVE' as MemberStatus, role: 'RESEARCHER' as MemberRole, joinedYear: currentYear - 3, scholarship: 48000 },
      { name: 'Dr. Erez Levanon', rank: 'POSTDOC' as MemberRank, status: 'ALUMNI' as MemberStatus, role: 'RESEARCHER' as MemberRole, joinedYear: currentYear - 6, scholarship: 50000 },
      // PhD Students
      { name: 'Amit Cohen', rank: 'PhD' as MemberRank, status: 'ACTIVE' as MemberStatus, role: 'STUDENT' as MemberRole, joinedYear: currentYear - 3, scholarship: 38000 },
      { name: 'Nir Goldberg', rank: 'PhD' as MemberRank, status: 'ACTIVE' as MemberStatus, role: 'STUDENT' as MemberRole, joinedYear: currentYear - 2, scholarship: 36000 },
      { name: 'Tamar Rosenberg', rank: 'PhD' as MemberRank, status: 'ACTIVE' as MemberStatus, role: 'STUDENT' as MemberRole, joinedYear: currentYear - 1, scholarship: 35000 },
      // MSc Students
      { name: 'David Ben-Ami', rank: 'MSc' as MemberRank, status: 'ACTIVE' as MemberStatus, role: 'STUDENT' as MemberRole, joinedYear: currentYear - 1, scholarship: 30000 },
      { name: 'Rachel Mizrahi', rank: 'MSc' as MemberRank, status: 'ACTIVE' as MemberStatus, role: 'STUDENT' as MemberRole, joinedYear: currentYear - 1, scholarship: 30000 },
      // Lab Manager
      { name: 'Yael Avraham', rank: 'MSc' as MemberRank, status: 'ACTIVE' as MemberStatus, role: 'LAB_MANAGER' as MemberRole, joinedYear: currentYear - 4, scholarship: undefined },
    ];

    const members: Member[] = [];
      for (const data of memberData) {
      const member = await this.factory.createMember({
            name: data.name,
        rank: data.rank,
        status: data.status,
        role: data.role,
            scholarship: data.scholarship,
        joinedDate: new Date(`${data.joinedYear}-09-01`),
      });
      members.push(member);

      // Add academic info for each member
      if (data.rank !== 'BSc') {
        await this.factory.createAcademicInfo({
              memberId: member.id,
              degree: data.rank === 'POSTDOC' ? 'PhD' : data.rank,
          field: ['Bioinformatics', 'Molecular Biology', 'Biochemistry'][Math.floor(Math.random() * 3)],
          institution: ['Tel Aviv University', 'Hebrew University', 'Weizmann Institute'][Math.floor(Math.random() * 3)],
          graduationYear: data.joinedYear - 1,
          });
        }
      }

    const activeMembers = members.filter(m => m.status === 'ACTIVE');

    // ========== SET PRESENCE STATUS FOR ACTIVE MEMBERS ==========
    const presenceStatuses: PresenceStatus[] = ['IN_LAB', 'WORKING_FROM_HOME', 'OUT'];
    for (let i = 0; i < activeMembers.length; i++) {
      // Vary presence status: most in lab, some WFH, few out
      const statusIndex = i < 6 ? 0 : i < 9 ? 1 : 2; // 6 in lab, 3 WFH, rest out
      const presenceStatus = presenceStatuses[statusIndex];
      
      await hasuraQuery(
        `mutation UpdateMemberPresence($id: String!, $presenceStatus: PresenceStatus!, $presenceUpdatedAt: timestamp!) {
          update_Member_by_pk(
            pk_columns: { id: $id },
            _set: { presenceStatus: $presenceStatus, presenceUpdatedAt: $presenceUpdatedAt }
          ) { id presenceStatus }
        }`,
        {
          id: activeMembers[i].id,
          presenceStatus,
          presenceUpdatedAt: new Date().toISOString(),
        }
      ).catch(() => {});
    }

    // ========== CREATE ATTENDANCE LOGS (past 30 days) ==========
    console.log('Creating attendance logs...');
    const attendanceLogs = [];
    for (let day = 0; day < 30; day++) {
      const date = new Date();
      date.setDate(date.getDate() - day);
      
      // Skip weekends
      if (date.getDay() === 0 || date.getDay() === 6) continue;
      
      for (let i = 0; i < activeMembers.length; i++) {
        // Deterministic "random" based on day and member index
        const seed = day * 100 + i;
        const rand = Math.sin(seed) * 10000;
        const r = rand - Math.floor(rand);
        
        // 60% IN_LAB, 25% WFH, 15% OUT
        const status: PresenceStatus = r < 0.6 ? 'IN_LAB' : r < 0.85 ? 'WORKING_FROM_HOME' : 'OUT';
        
        if (status === 'OUT') continue; // Don't log OUT days
        
        const startHour = 8 + Math.floor((Math.sin(seed + 1) * 10000 % 1) * 2);
        const durationHours = status === 'IN_LAB' 
          ? 6 + Math.floor((Math.sin(seed + 2) * 10000 % 1) * 4)
          : 4 + Math.floor((Math.sin(seed + 2) * 10000 % 1) * 6);
        
        const startTime = new Date(date);
        startTime.setHours(startHour, 0, 0, 0);
        const endTime = new Date(startTime);
        endTime.setHours(startTime.getHours() + durationHours);
        
        try {
          const log = await hasuraQuery<{ insert_AttendanceLog_one: { id: string } }>(
            `mutation InsertAttendanceLog($object: AttendanceLog_insert_input!) {
              insert_AttendanceLog_one(object: $object) { id memberId status startTime endTime }
            }`,
            {
              object: {
                memberId: activeMembers[i].id,
                status,
                startTime: startTime.toISOString(),
                endTime: endTime.toISOString(),
                source: 'AUTO',
              }
            }
          );
          attendanceLogs.push(log.insert_AttendanceLog_one);
        } catch {
          // Ignore errors
        }
      }
    }

    // ========== CREATE PLANNED ATTENDANCE (next 7 days) ==========
    console.log('Creating planned attendance...');
    const plannedAttendances = [];
    for (let day = 1; day <= 7; day++) {
      const plannedDate = new Date();
      plannedDate.setDate(plannedDate.getDate() + day);
      
      // Skip weekends
      if (plannedDate.getDay() === 0 || plannedDate.getDay() === 6) continue;
      
      for (let i = 0; i < Math.min(activeMembers.length, 5); i++) {
        const seed = day * 100 + i;
        const rand = Math.sin(seed) * 10000;
        const r = rand - Math.floor(rand);
        const status: PresenceStatus = r < 0.7 ? 'IN_LAB' : 'WORKING_FROM_HOME';
        
        try {
          const planned = await hasuraQuery<{ insert_PlannedAttendance_one: { id: string } }>(
            `mutation InsertPlannedAttendance($object: PlannedAttendance_insert_input!) {
              insert_PlannedAttendance_one(object: $object) { id memberId plannedDate plannedStatus }
            }`,
            {
              object: {
                memberId: activeMembers[i].id,
                plannedDate: plannedDate.toISOString().split('T')[0],
                plannedStatus: status,
                expectedArrival: '09:00:00',
              }
            }
          );
          plannedAttendances.push(planned.insert_PlannedAttendance_one);
        } catch {
          // Ignore errors
        }
      }
    }

    // ========== CREATE ADMIN USER ==========
    // Create admin user linked to PI
    const adminUser = await this.createAdminUser(members[0].id); // Link to Prof. Sarah Cohen

    // ========== CREATE PROJECTS ==========
    const projectTitles = [
      'Genome Sequencing Analysis', 'Protein Structure Prediction', 'CRISPR Gene Editing',
      'Single-Cell RNA Sequencing', 'Machine Learning for Genomics', 'Cancer Biomarker Discovery',
      'Epigenetic Regulation', 'Drug Target Identification', 'Bioinformatics Pipeline',
      'Gene Expression Profiling'
    ];

    const projects: Project[] = [];
    for (let i = 0; i < 10; i++) {
      const yearOffset = Math.floor(i / 3);
      const startYear = currentYear - yearOffset;
      
      const project = await this.factory.createProject({
          title: projectTitles[i],
          description: `Research project focusing on ${projectTitles[i].toLowerCase()}`,
        startDate: new Date(`${startYear}-01-01`),
        endDate: yearOffset > 1 ? new Date(`${startYear + 2}-12-31`) : undefined,
      });
      projects.push(project);

      // Link members to project via many-to-many
      const projectMembers = activeMembers.slice(0, 2 + Math.floor(Math.random() * 3));
      for (const member of projectMembers) {
        await hasuraQuery(
          `mutation LinkMemberToProject($projectId: String!, $memberId: String!) {
            insert__ProjectMembers_one(object: { A: $memberId, B: $projectId }) { A B }
          }`,
          { projectId: project.id, memberId: member.id }
        ).catch(() => {}); // Ignore duplicates
      }
    }

    // ========== CREATE GRANTS ==========
    const grantNames = [
      'ISF Research Grant', 'ERC Starting Grant', 'BIRAX Research Grant',
      'NIH Biomedical Fund', 'Horizon Europe Grant', 'Marie Curie Fellowship'
    ];

    const grants: Grant[] = [];
    for (let i = 0; i < 6; i++) {
      const grantYear = currentYear - Math.floor(i / 2);
      const grant = await this.factory.createGrant({
          name: `${grantNames[i]} ${grantYear}`,
        budget: 200000 + Math.floor(Math.random() * 800000),
          startDate: new Date(`${grantYear}-01-01`),
        endDate: new Date(`${grantYear + 2}-12-31`),
      });
      grants.push(grant);

      // Link grants to projects
      const project = projects[Math.floor(Math.random() * projects.length)];
      await hasuraQuery(
        `mutation LinkGrantToProject($grantId: String!, $projectId: String!) {
          insert__GrantToProject_one(object: { A: $grantId, B: $projectId }) { A B }
        }`,
        { grantId: grant.id, projectId: project.id }
      ).catch(() => {});
    }

    // ========== CREATE EQUIPMENT ==========
    const equipmentNames = [
      'Illumina NextSeq 550', 'Confocal Microscope', 'High-Speed Centrifuge',
      'Flow Cytometer', 'PCR Machine', 'Gel Electrophoresis System',
      'Cell Culture Incubator', 'NanoDrop Spectrophotometer', 'Real-Time PCR System'
    ];

    const equipment = [];
    for (let i = 0; i < 9; i++) {
      const eq = await this.factory.createEquipment({
        name: equipmentNames[i],
        description: `Laboratory equipment: ${equipmentNames[i]}`,
        serialNumber: `SN-${currentYear}-${String(i + 1).padStart(3, '0')}`,
        status: i === 0 ? 'MAINTENANCE' : undefined,
        memberId: i < 2 ? activeMembers[i]?.id : undefined,
      });
      equipment.push(eq);
      }

    // ========== CREATE EVENTS ==========
    const events = [];
    for (let i = 0; i < 10; i++) {
      const event = await this.factory.createEvent({
        title: ['Weekly Lab Meeting', 'Journal Club', 'Progress Presentation', 'Guest Seminar'][i % 4],
        description: 'Lab event',
        date: new Date(Date.now() + i * 7 * 24 * 60 * 60 * 1000),
        location: ['Conference Room A', 'Conference Room B', 'Lab'][i % 3],
      });
      events.push(event);
    }

    // ========== CREATE PUBLICATIONS ==========
    const publications = [];
    for (let i = 0; i < 15; i++) {
      const pub = await this.factory.createPublication({
        title: `Research Paper on ${projectTitles[i % projectTitles.length]}`,
        published: new Date(`${currentYear - Math.floor(i / 5)}-${(i % 12) + 1}-15`),
        doi: `10.1234/example.${currentYear}.${String(i + 1).padStart(3, '0')}`,
      });
      publications.push(pub);
    }

    // ========== CREATE PROTOCOLS ==========
    const protocols = [];
    for (let i = 0; i < 8; i++) {
      const protocol = await this.factory.createProtocol({
        title: ['DNA Extraction', 'PCR Amplification', 'Cell Culture', 'Western Blot', 'ELISA', 'Flow Cytometry', 'RNA Extraction', 'qRT-PCR'][i],
        category: ['WET_LAB', 'COMPUTATIONAL', 'SAFETY', 'GENERAL'][i % 4] as 'WET_LAB' | 'COMPUTATIONAL' | 'SAFETY' | 'GENERAL',
        authorId: members[Math.floor(Math.random() * members.length)].id,
        projectId: projects[Math.floor(Math.random() * projects.length)].id,
      });
      protocols.push(protocol);
    }

    // ========== CREATE EXPENSES ==========
    for (let i = 0; i < 15; i++) {
    await this.factory.createExpense({
        description: ['Reagents', 'Equipment repair', 'Software license', 'Lab supplies', 'Conference'][i % 5],
        amount: 500 + Math.floor(Math.random() * 5000),
        date: new Date(Date.now() - i * 7 * 24 * 60 * 60 * 1000),
        projectId: projects[Math.floor(Math.random() * projects.length)].id,
        grantId: grants[Math.floor(Math.random() * grants.length)]?.id,
      });
    }

    // ========== CREATE BOOKINGS ==========
    for (let i = 0; i < 10; i++) {
      const startTime = new Date();
      startTime.setDate(startTime.getDate() + i);
      startTime.setHours(9 + Math.floor(Math.random() * 8), 0, 0, 0);
      const endTime = new Date(startTime);
      endTime.setHours(startTime.getHours() + 2);

    await this.factory.createBooking({
        startTime,
        endTime,
        purpose: ['Sample analysis', 'Training', 'Research session'][i % 3],
        equipmentId: equipment[Math.floor(Math.random() * equipment.length)].id,
        memberId: activeMembers[Math.floor(Math.random() * activeMembers.length)].id,
        projectId: projects[Math.floor(Math.random() * projects.length)].id,
      });
    }

    // ========== CREATE COLLABORATORS ==========
    const collaborators = [];
    const collabNames = ['Dr. John Smith', 'Dr. Maria Garcia', 'Dr. Chen Wei', 'Dr. Ahmed Hassan', 'Dr. Sophie Martin'];
    for (let i = 0; i < 5; i++) {
      const collab = await this.factory.createCollaborator({
        name: collabNames[i],
        organization: ['Harvard', 'MIT', 'Stanford', 'Oxford', 'Cambridge'][i],
      });
      collaborators.push(collab);
    }

    return {
      members,
      projects,
      grants,
      equipment,
      events,
      publications,
      protocols,
      collaborators,
      adminUser,
      attendanceLogs,
      plannedAttendances,
    };
  }

  /**
   * Creates an admin user with password authentication
   */
  async createAdminUser(memberId?: string) {
    const bcrypt = require('bcryptjs');
    const hashedPassword = await bcrypt.hash('Admin123!', 12);
    
    const result = await hasuraQuery<{ insert_User_one: { id: string; name: string; email: string; role: string } }>(
      `mutation CreateAdminUser($object: User_insert_input!) {
        insert_User_one(object: $object) { id name email role }
      }`,
      {
      object: {
        name: 'Admin User',
        email: 'admin@lab.com',
        emailVerified: new Date().toISOString(),
        password: hashedPassword,
        role: 'admin',
        memberId: memberId || null,
        updatedAt: new Date().toISOString(),
      }
      }
    );
    
    console.log(`✅ Admin user created: ${result.insert_User_one.email} (password: Admin123!)`);
    return result.insert_User_one;
  }

  /**
   * Creates a minimal setup for quick testing
   */
  async createMinimalSetup() {
    const member = await this.factory.createMember({
      name: 'Test Member',
          rank: 'MSc',
          status: 'ACTIVE',
          role: 'STUDENT',
          scholarship: 30000,
    });

    const project = await this.factory.createProject({
      title: 'Test Project',
    });

    // Link member to project
    await hasuraQuery(
      `mutation LinkMemberToProject($projectId: String!, $memberId: String!) {
        insert__ProjectMembers_one(object: { A: $memberId, B: $projectId }) { A B }
      }`,
      { projectId: project.id, memberId: member.id }
    ).catch(() => {});

    const grant = await this.factory.createGrant({
      name: 'Test Grant',
      budget: 100000,
      startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
      endDate: new Date(Date.now() + 335 * 24 * 60 * 60 * 1000),
    });

    // Link grant to project
    await hasuraQuery(
      `mutation LinkGrantToProject($grantId: String!, $projectId: String!) {
        insert__GrantToProject_one(object: { A: $grantId, B: $projectId }) { A B }
      }`,
      { grantId: grant.id, projectId: project.id }
    ).catch(() => {});

    return { member, project, grant };
  }

  /**
   * Creates a project with expenses to test budget calculations
   */
  async createProjectWithExpenses() {
    const project = await this.factory.createProject();
    const grant = await this.factory.createGrant({ budget: 100000 });

    // Link grant to project
    await hasuraQuery(
      `mutation LinkGrantToProject($grantId: String!, $projectId: String!) {
        insert__GrantToProject_one(object: { A: $grantId, B: $projectId }) { A B }
      }`,
      { grantId: grant.id, projectId: project.id }
    ).catch(() => {});

    const expenses = await Promise.all([
      this.factory.createExpense({ amount: 10000, projectId: project.id, grantId: grant.id }),
      this.factory.createExpense({ amount: 5000, projectId: project.id, grantId: grant.id }),
      this.factory.createExpense({ amount: 3000, projectId: project.id, grantId: grant.id }),
    ]);

    return { project, grant, expenses };
  }
}
