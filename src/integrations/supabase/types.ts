export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      access_logs: {
        Row: {
          action: string
          auth_user_id: string | null
          city: string | null
          country: string | null
          created_at: string
          email: string | null
          id: string
          ip_address: string | null
          metadata: Json | null
          role: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          auth_user_id?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          email?: string | null
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          role?: string | null
          user_agent?: string | null
        }
        Update: {
          action?: string
          auth_user_id?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          email?: string | null
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          role?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      agency_members: {
        Row: {
          active: boolean
          agency_client_id: string
          auth_user_id: string
          created_at: string
          created_by: string | null
          email: string
          id: string
          name: string
          permissions: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          agency_client_id: string
          auth_user_id: string
          created_at?: string
          created_by?: string | null
          email: string
          id?: string
          name: string
          permissions?: string[]
          updated_at?: string
        }
        Update: {
          active?: boolean
          agency_client_id?: string
          auth_user_id?: string
          created_at?: string
          created_by?: string | null
          email?: string
          id?: string
          name?: string
          permissions?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "agency_members_agency_client_id_fkey"
            columns: ["agency_client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      agency_platform_tiers: {
        Row: {
          adscale_pct: number
          created_at: string
          id: string
          min_weekly_spend: number
          name: string
          suggested_agency_pct: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          adscale_pct: number
          created_at?: string
          id?: string
          min_weekly_spend?: number
          name: string
          suggested_agency_pct?: number
          updated_at?: string
        }
        Update: {
          adscale_pct?: number
          created_at?: string
          id?: string
          min_weekly_spend?: number
          name?: string
          suggested_agency_pct?: number
          updated_at?: string
        }
        Relationships: []
      }
      agency_settings: {
        Row: {
          agency_client_id: string
          brand_name: string | null
          byod_anon_key: string | null
          byod_initialized_at: string | null
          byod_url: string | null
          created_at: string
          custom_domain: string | null
          data_mode: string
          domain_a_ip: string | null
          domain_activated_at: string | null
          domain_admin_note: string | null
          domain_requested_at: string | null
          domain_status: string | null
          domain_txt_value: string | null
          favicon_url: string | null
          logo_url: string | null
          primary_color: string | null
          signup_terms_en: string | null
          signup_terms_pt: string | null
          signup_terms_updated_at: string | null
          signup_terms_version: string | null
          site_title: string | null
          slug: string | null
          support_whatsapp: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agency_client_id: string
          brand_name?: string | null
          byod_anon_key?: string | null
          byod_initialized_at?: string | null
          byod_url?: string | null
          created_at?: string
          custom_domain?: string | null
          data_mode?: string
          domain_a_ip?: string | null
          domain_activated_at?: string | null
          domain_admin_note?: string | null
          domain_requested_at?: string | null
          domain_status?: string | null
          domain_txt_value?: string | null
          favicon_url?: string | null
          logo_url?: string | null
          primary_color?: string | null
          signup_terms_en?: string | null
          signup_terms_pt?: string | null
          signup_terms_updated_at?: string | null
          signup_terms_version?: string | null
          site_title?: string | null
          slug?: string | null
          support_whatsapp?: string | null
          updated_at?: string
        }
        Update: {
          agency_client_id?: string
          brand_name?: string | null
          byod_anon_key?: string | null
          byod_initialized_at?: string | null
          byod_url?: string | null
          created_at?: string
          custom_domain?: string | null
          data_mode?: string
          domain_a_ip?: string | null
          domain_activated_at?: string | null
          domain_admin_note?: string | null
          domain_requested_at?: string | null
          domain_status?: string | null
          domain_txt_value?: string | null
          favicon_url?: string | null
          logo_url?: string | null
          primary_color?: string | null
          signup_terms_en?: string | null
          signup_terms_pt?: string | null
          signup_terms_updated_at?: string | null
          signup_terms_version?: string | null
          site_title?: string | null
          slug?: string | null
          support_whatsapp?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "agency_settings_agency_client_id_fkey"
            columns: ["agency_client_id"]
            isOneToOne: true
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      agency_sub_client_accounts: {
        Row: {
          ad_account_id: string
          agency_client_id: string
          created_at: string
          id: string
          sub_client_id: string
        }
        ComputedFields: never
        Insert: {
          ad_account_id: string
          agency_client_id: string
          created_at?: string
          id?: string
          sub_client_id: string
        }
        Update: {
          ad_account_id?: string
          agency_client_id?: string
          created_at?: string
          id?: string
          sub_client_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agency_sub_client_accounts_ad_account_id_fkey"
            columns: ["ad_account_id"]
            isOneToOne: true
            referencedRelation: "meta_ad_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agency_sub_client_accounts_agency_client_id_fkey"
            columns: ["agency_client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agency_sub_client_accounts_sub_client_id_fkey"
            columns: ["sub_client_id"]
            isOneToOne: false
            referencedRelation: "agency_sub_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      agency_sub_client_credits: {
        Row: {
          agency_client_id: string
          amount: number
          created_at: string
          date: string
          id: string
          note: string | null
          status: string
          sub_client_id: string
        }
        ComputedFields: never
        Insert: {
          agency_client_id: string
          amount: number
          created_at?: string
          date?: string
          id?: string
          note?: string | null
          status?: string
          sub_client_id: string
        }
        Update: {
          agency_client_id?: string
          amount?: number
          created_at?: string
          date?: string
          id?: string
          note?: string | null
          status?: string
          sub_client_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agency_sub_client_credits_agency_client_id_fkey"
            columns: ["agency_client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agency_sub_client_credits_sub_client_id_fkey"
            columns: ["sub_client_id"]
            isOneToOne: false
            referencedRelation: "agency_sub_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      agency_sub_clients: {
        Row: {
          agency_client_id: string
          client_id: string | null
          created_at: string
          email: string | null
          id: string
          name: string
          notes: string | null
          phone: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agency_client_id: string
          client_id?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name: string
          notes?: string | null
          phone?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          agency_client_id?: string
          client_id?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "agency_sub_clients_agency_client_id_fkey"
            columns: ["agency_client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      agency_support_tasks: {
        Row: {
          account_naming: string | null
          agency_client_id: string
          bm_id: string | null
          category: string
          created_at: string
          description: string | null
          id: string
          resolved_at: string | null
          status: string
          structure_type: string
          sub_client_id: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_naming?: string | null
          agency_client_id: string
          bm_id?: string | null
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          resolved_at?: string | null
          status?: string
          structure_type?: string
          sub_client_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          account_naming?: string | null
          agency_client_id?: string
          bm_id?: string | null
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          resolved_at?: string | null
          status?: string
          structure_type?: string
          sub_client_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "agency_support_tasks_agency_client_id_fkey"
            columns: ["agency_client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agency_support_tasks_sub_client_id_fkey"
            columns: ["sub_client_id"]
            isOneToOne: false
            referencedRelation: "agency_sub_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      agency_terms_acceptances: {
        Row: {
          accepted_at: string
          accepted_by: string
          agency_client_id: string
          content_hash: string
          id: string
          language: string
          user_agent: string | null
          version: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string
          accepted_by?: string
          agency_client_id: string
          content_hash: string
          id?: string
          language?: string
          user_agent?: string | null
          version: string
        }
        Update: {
          accepted_at?: string
          accepted_by?: string
          agency_client_id?: string
          content_hash?: string
          id?: string
          language?: string
          user_agent?: string | null
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "agency_terms_acceptances_agency_client_id_fkey"
            columns: ["agency_client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      agency_tiers: {
        Row: {
          agency_client_id: string
          allow_subsidy: boolean
          created_at: string
          id: string
          min_weekly_spend: number
          name: string
          sub_client_id: string | null
          total_pct: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agency_client_id: string
          allow_subsidy?: boolean
          created_at?: string
          id?: string
          min_weekly_spend?: number
          name: string
          sub_client_id?: string | null
          total_pct: number
          updated_at?: string
        }
        Update: {
          agency_client_id?: string
          allow_subsidy?: boolean
          created_at?: string
          id?: string
          min_weekly_spend?: number
          name?: string
          sub_client_id?: string | null
          total_pct?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "agency_tiers_agency_client_id_fkey"
            columns: ["agency_client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agency_tiers_sub_client_id_fkey"
            columns: ["sub_client_id"]
            isOneToOne: false
            referencedRelation: "agency_sub_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      area_responsibles: {
        Row: {
          area: string
          created_at: string
          created_by: string | null
          id: string
          support_user_id: string
        }
        ComputedFields: never
        Insert: {
          area: string
          created_at?: string
          created_by?: string | null
          id?: string
          support_user_id: string
        }
        Update: {
          area?: string
          created_at?: string
          created_by?: string | null
          id?: string
          support_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "area_responsibles_support_user_id_fkey"
            columns: ["support_user_id"]
            isOneToOne: false
            referencedRelation: "support_users"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          actor_email: string | null
          actor_id: string | null
          actor_role: string | null
          after: Json | null
          before: Json | null
          created_at: string
          entity: string
          entity_id: string | null
          id: string
          metadata: Json | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_email?: string | null
          actor_id?: string | null
          actor_role?: string | null
          after?: Json | null
          before?: Json | null
          created_at?: string
          entity: string
          entity_id?: string | null
          id?: string
          metadata?: Json | null
        }
        Update: {
          action?: string
          actor_email?: string | null
          actor_id?: string | null
          actor_role?: string | null
          after?: Json | null
          before?: Json | null
          created_at?: string
          entity?: string
          entity_id?: string | null
          id?: string
          metadata?: Json | null
        }
        Relationships: []
      }
      billing_invoices: {
        Row: {
          amount_brl: number | null
          amount_usd: number
          client_id: string
          created_at: string
          due_date: string | null
          external_reference: string
          fx_rate: number | null
          id: string
          last_reminder_at: string | null
          marked_paid_by: string | null
          mercado_pago_payment_id: string | null
          note: string | null
          paid_at: string | null
          provider: string
          qr_code: string | null
          qr_code_base64: string | null
          raw_response: Json | null
          reminders_sent: number
          status: string
          ticket_url: string | null
          updated_at: string
          week_end: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          amount_brl?: number | null
          amount_usd?: number
          client_id: string
          created_at?: string
          due_date?: string | null
          external_reference: string
          fx_rate?: number | null
          id?: string
          last_reminder_at?: string | null
          marked_paid_by?: string | null
          mercado_pago_payment_id?: string | null
          note?: string | null
          paid_at?: string | null
          provider?: string
          qr_code?: string | null
          qr_code_base64?: string | null
          raw_response?: Json | null
          reminders_sent?: number
          status?: string
          ticket_url?: string | null
          updated_at?: string
          week_end: string
          week_start: string
        }
        Update: {
          amount_brl?: number | null
          amount_usd?: number
          client_id?: string
          created_at?: string
          due_date?: string | null
          external_reference?: string
          fx_rate?: number | null
          id?: string
          last_reminder_at?: string | null
          marked_paid_by?: string | null
          mercado_pago_payment_id?: string | null
          note?: string | null
          paid_at?: string | null
          provider?: string
          qr_code?: string | null
          qr_code_base64?: string | null
          raw_response?: Json | null
          reminders_sent?: number
          status?: string
          ticket_url?: string | null
          updated_at?: string
          week_end?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "billing_invoices_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_week_snapshots: {
        Row: {
          client_id: string
          closed_by: string | null
          closed_by_email: string | null
          commission_amount: number
          commission_pct: number
          created_at: string
          currency: string
          id: string
          items: NonNullable<Json>
          notes: string | null
          timezone_note: string | null
          total_spend: number
          updated_at: string
          week_end: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          closed_by?: string | null
          closed_by_email?: string | null
          commission_amount?: number
          commission_pct?: number
          created_at?: string
          currency?: string
          id?: string
          items?: NonNullable<Json>
          notes?: string | null
          timezone_note?: string | null
          total_spend?: number
          updated_at?: string
          week_end: string
          week_start: string
        }
        Update: {
          client_id?: string
          closed_by?: string | null
          closed_by_email?: string | null
          commission_amount?: number
          commission_pct?: number
          created_at?: string
          currency?: string
          id?: string
          items?: NonNullable<Json>
          notes?: string | null
          timezone_note?: string | null
          total_spend?: number
          updated_at?: string
          week_end?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "billing_week_snapshots_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      bm_activity_log: {
        Row: {
          accounts_available: number | null
          activity_date: string
          activity_notes: string
          availability: string
          bm_id: string | null
          created_at: string
          created_by: string | null
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accounts_available?: number | null
          activity_date?: string
          activity_notes: string
          availability?: string
          bm_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          updated_at?: string
        }
        Update: {
          accounts_available?: number | null
          activity_date?: string
          activity_notes?: string
          availability?: string
          bm_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bm_activity_log_bm_id_fkey"
            columns: ["bm_id"]
            isOneToOne: false
            referencedRelation: "meta_business_managers"
            referencedColumns: ["id"]
          },
        ]
      }
      bm_backup_assignments: {
        Row: {
          backup_id: string
          bm_id: string
          created_at: string
          id: string
        }
        ComputedFields: never
        Insert: {
          backup_id: string
          bm_id: string
          created_at?: string
          id?: string
        }
        Update: {
          backup_id?: string
          bm_id?: string
          created_at?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bm_backup_assignments_backup_id_fkey"
            columns: ["backup_id"]
            isOneToOne: false
            referencedRelation: "bm_backups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bm_backup_assignments_bm_id_fkey"
            columns: ["bm_id"]
            isOneToOne: false
            referencedRelation: "meta_business_managers"
            referencedColumns: ["id"]
          },
        ]
      }
      bm_backups: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          kind: string | null
          last_verified_at: string | null
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          kind?: string | null
          last_verified_at?: string | null
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          kind?: string | null
          last_verified_at?: string | null
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      bm_detected_users: {
        Row: {
          bm_id: string
          id: string
          meta_user_id: string
          scanned_at: string
          user_email: string | null
          user_kind: string | null
          user_name: string | null
          user_role: string | null
        }
        ComputedFields: never
        Insert: {
          bm_id: string
          id?: string
          meta_user_id: string
          scanned_at?: string
          user_email?: string | null
          user_kind?: string | null
          user_name?: string | null
          user_role?: string | null
        }
        Update: {
          bm_id?: string
          id?: string
          meta_user_id?: string
          scanned_at?: string
          user_email?: string | null
          user_kind?: string | null
          user_name?: string | null
          user_role?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bm_detected_users_bm_id_fkey"
            columns: ["bm_id"]
            isOneToOne: false
            referencedRelation: "meta_business_managers"
            referencedColumns: ["id"]
          },
        ]
      }
      bm_notes: {
        Row: {
          author_id: string | null
          author_name: string | null
          bm_id: string | null
          content: string
          created_at: string
          id: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          author_name?: string | null
          bm_id?: string | null
          content: string
          created_at?: string
          id?: string
        }
        Update: {
          author_id?: string | null
          author_name?: string | null
          bm_id?: string | null
          content?: string
          created_at?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bm_notes_bm_id_fkey"
            columns: ["bm_id"]
            isOneToOne: false
            referencedRelation: "meta_business_managers"
            referencedColumns: ["id"]
          },
        ]
      }
      bm_profiles: {
        Row: {
          bm_id: string
          created_at: string
          created_by: string | null
          id: string
          is_whitelisted: boolean
          meta_user_id: string | null
          meta_user_kind: string | null
          notes: string | null
          profile_name: string
          profile_role: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bm_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_whitelisted?: boolean
          meta_user_id?: string | null
          meta_user_kind?: string | null
          notes?: string | null
          profile_name: string
          profile_role?: string | null
          updated_at?: string
        }
        Update: {
          bm_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_whitelisted?: boolean
          meta_user_id?: string | null
          meta_user_kind?: string | null
          notes?: string | null
          profile_name?: string
          profile_role?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bm_profiles_bm_id_fkey"
            columns: ["bm_id"]
            isOneToOne: false
            referencedRelation: "meta_business_managers"
            referencedColumns: ["id"]
          },
        ]
      }
      client_notification_reads: {
        Row: {
          auth_user_id: string
          event_id: string
          id: string
          read_at: string
        }
        ComputedFields: never
        Insert: {
          auth_user_id: string
          event_id: string
          id?: string
          read_at?: string
        }
        Update: {
          auth_user_id?: string
          event_id?: string
          id?: string
          read_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_notification_reads_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "meta_critical_events"
            referencedColumns: ["id"]
          },
        ]
      }
      client_terms_acceptances: {
        Row: {
          accepted_at: string
          auth_user_id: string | null
          client_id: string | null
          email: string
          id: string
          ip_address: string | null
          terms_version: string
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string
          auth_user_id?: string | null
          client_id?: string | null
          email: string
          id?: string
          ip_address?: string | null
          terms_version: string
          user_agent?: string | null
        }
        Update: {
          accepted_at?: string
          auth_user_id?: string | null
          client_id?: string | null
          email?: string
          id?: string
          ip_address?: string | null
          terms_version?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      clients: {
        Row: {
          ad_accounts: number | null
          agency_enabled_at: string | null
          approval_status: string
          approved_at: string | null
          approved_by: string | null
          auth_user_id: string | null
          blocked_accounts: number | null
          client_type: string
          cnpj: string | null
          company_name: string | null
          created_at: string
          custom_tiers: Json | null
          email: string
          fixed_value: number | null
          how_found_us: string | null
          id: string
          is_agency: boolean
          meta_app_id: string | null
          monthly_investment: string | null
          name: string
          niche: string | null
          notify_whatsapp: boolean
          number: string | null
          observations: string | null
          partner_id: string | null
          payment_type: string
          percentage_value: number | null
          phone: string | null
          plan_credit: number
          plan_credit_start_date: string | null
          preferred_language: string | null
          referral_code: string | null
          referred_at: string | null
          referred_by_client_id: string | null
          rejection_reason: string | null
          updated_at: string
          used_accounts: number | null
          whatsapp_group_link: string | null
          whatsapp_phone: string | null
        }
        ComputedFields: never
        Insert: {
          ad_accounts?: number | null
          agency_enabled_at?: string | null
          approval_status?: string
          approved_at?: string | null
          approved_by?: string | null
          auth_user_id?: string | null
          blocked_accounts?: number | null
          client_type?: string
          cnpj?: string | null
          company_name?: string | null
          created_at?: string
          custom_tiers?: Json | null
          email: string
          fixed_value?: number | null
          how_found_us?: string | null
          id?: string
          is_agency?: boolean
          meta_app_id?: string | null
          monthly_investment?: string | null
          name: string
          niche?: string | null
          notify_whatsapp?: boolean
          number?: string | null
          observations?: string | null
          partner_id?: string | null
          payment_type?: string
          percentage_value?: number | null
          phone?: string | null
          plan_credit?: number
          plan_credit_start_date?: string | null
          preferred_language?: string | null
          referral_code?: string | null
          referred_at?: string | null
          referred_by_client_id?: string | null
          rejection_reason?: string | null
          updated_at?: string
          used_accounts?: number | null
          whatsapp_group_link?: string | null
          whatsapp_phone?: string | null
        }
        Update: {
          ad_accounts?: number | null
          agency_enabled_at?: string | null
          approval_status?: string
          approved_at?: string | null
          approved_by?: string | null
          auth_user_id?: string | null
          blocked_accounts?: number | null
          client_type?: string
          cnpj?: string | null
          company_name?: string | null
          created_at?: string
          custom_tiers?: Json | null
          email?: string
          fixed_value?: number | null
          how_found_us?: string | null
          id?: string
          is_agency?: boolean
          meta_app_id?: string | null
          monthly_investment?: string | null
          name?: string
          niche?: string | null
          notify_whatsapp?: boolean
          number?: string | null
          observations?: string | null
          partner_id?: string | null
          payment_type?: string
          percentage_value?: number | null
          phone?: string | null
          plan_credit?: number
          plan_credit_start_date?: string | null
          preferred_language?: string | null
          referral_code?: string | null
          referred_at?: string | null
          referred_by_client_id?: string | null
          rejection_reason?: string | null
          updated_at?: string
          used_accounts?: number | null
          whatsapp_group_link?: string | null
          whatsapp_phone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clients_meta_app_id_fkey"
            columns: ["meta_app_id"]
            isOneToOne: false
            referencedRelation: "meta_apps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clients_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clients_referred_by_client_id_fkey"
            columns: ["referred_by_client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      commission_sync_log: {
        Row: {
          created_at: string
          duration_ms: number | null
          error_count: number
          error_message: string | null
          id: string
          inserted_count: number
          skipped_count: number
          source: string
          triggered_by: string | null
          triggered_by_email: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_ms?: number | null
          error_count?: number
          error_message?: string | null
          id?: string
          inserted_count?: number
          skipped_count?: number
          source?: string
          triggered_by?: string | null
          triggered_by_email?: string | null
        }
        Update: {
          created_at?: string
          duration_ms?: number | null
          error_count?: number
          error_message?: string | null
          id?: string
          inserted_count?: number
          skipped_count?: number
          source?: string
          triggered_by?: string | null
          triggered_by_email?: string | null
        }
        Relationships: []
      }
      commission_tiers: {
        Row: {
          created_at: string
          id: string
          min_spend: number
          pct: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          min_spend: number
          pct: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          min_spend?: number
          pct?: number
          updated_at?: string
        }
        Relationships: []
      }
      commissions: {
        Row: {
          ad_spend: number | null
          amount: number
          billing_week_end: string | null
          billing_week_start: string | null
          client_id: string
          created_at: string
          date: string
          id: string
          is_weekly_billing: boolean | null
          note: string | null
          percentual_aplicado: number | null
          status: string | null
          type: string
          valor_pago: number | null
          valor_pendente: number | null
        }
        ComputedFields: never
        Insert: {
          ad_spend?: number | null
          amount: number
          billing_week_end?: string | null
          billing_week_start?: string | null
          client_id: string
          created_at?: string
          date?: string
          id?: string
          is_weekly_billing?: boolean | null
          note?: string | null
          percentual_aplicado?: number | null
          status?: string | null
          type?: string
          valor_pago?: number | null
          valor_pendente?: number | null
        }
        Update: {
          ad_spend?: number | null
          amount?: number
          billing_week_end?: string | null
          billing_week_start?: string | null
          client_id?: string
          created_at?: string
          date?: string
          id?: string
          is_weekly_billing?: boolean | null
          note?: string | null
          percentual_aplicado?: number | null
          status?: string | null
          type?: string
          valor_pago?: number | null
          valor_pendente?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "commissions_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      download_audit_log: {
        Row: {
          created_at: string
          download_released: boolean
          error_message: string | null
          file_path: string | null
          id: string
          ip: string | null
          marketplace_order_id: string | null
          product_id: string | null
          requested_by: string | null
          signed_url_expires_at: string | null
          success: boolean
          user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          download_released?: boolean
          error_message?: string | null
          file_path?: string | null
          id?: string
          ip?: string | null
          marketplace_order_id?: string | null
          product_id?: string | null
          requested_by?: string | null
          signed_url_expires_at?: string | null
          success?: boolean
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          download_released?: boolean
          error_message?: string | null
          file_path?: string | null
          id?: string
          ip?: string | null
          marketplace_order_id?: string | null
          product_id?: string | null
          requested_by?: string | null
          signed_url_expires_at?: string | null
          success?: boolean
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "download_audit_log_marketplace_order_id_fkey"
            columns: ["marketplace_order_id"]
            isOneToOne: false
            referencedRelation: "marketplace_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      financial_accounts: {
        Row: {
          account_type: string
          active: boolean
          created_at: string
          currency: string
          id: string
          initial_balance: number
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_type?: string
          active?: boolean
          created_at?: string
          currency?: string
          id?: string
          initial_balance?: number
          name: string
          updated_at?: string
        }
        Update: {
          account_type?: string
          active?: boolean
          created_at?: string
          currency?: string
          id?: string
          initial_balance?: number
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      internal_tasks: {
        Row: {
          assigned_to: string | null
          category: string
          client_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          due_date: string | null
          id: string
          priority: string
          scope: string
          status: string
          structure_type: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          category?: string
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          priority?: string
          scope?: string
          status?: string
          structure_type?: string
          title: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          category?: string
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          priority?: string
          scope?: string
          status?: string
          structure_type?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      manual_adjustments: {
        Row: {
          ad_account_ids: string[] | null
          ad_account_names: string[] | null
          adjustment_type: string
          client_id: string | null
          client_name: string | null
          created_at: string
          delta: number | null
          id: string
          metadata: Json | null
          new_value: number | null
          performed_by: string | null
          performed_by_email: string | null
          period_end: string | null
          period_start: string | null
          previous_value: number | null
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          ad_account_ids?: string[] | null
          ad_account_names?: string[] | null
          adjustment_type: string
          client_id?: string | null
          client_name?: string | null
          created_at?: string
          delta?: never
          id?: string
          metadata?: Json | null
          new_value?: number | null
          performed_by?: string | null
          performed_by_email?: string | null
          period_end?: string | null
          period_start?: string | null
          previous_value?: number | null
          reason?: string | null
        }
        Update: {
          ad_account_ids?: string[] | null
          ad_account_names?: string[] | null
          adjustment_type?: string
          client_id?: string | null
          client_name?: string | null
          created_at?: string
          delta?: never
          id?: string
          metadata?: Json | null
          new_value?: number | null
          performed_by?: string | null
          performed_by_email?: string | null
          period_end?: string | null
          period_start?: string | null
          previous_value?: number | null
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "manual_adjustments_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      marketplace_asset_accounts: {
        Row: {
          account_number: number
          asset_id: string
          ciclo: number
          created_at: string
          divida: number
          extensao_limite: number | null
          gastos: number
          id: string
          is_prepaid: boolean
          limite_meta: number
          saldo: number
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_number?: number
          asset_id: string
          ciclo?: number
          created_at?: string
          divida?: number
          extensao_limite?: number | null
          gastos?: number
          id?: string
          is_prepaid?: boolean
          limite_meta?: number
          saldo?: number
          status?: string
          updated_at?: string
        }
        Update: {
          account_number?: number
          asset_id?: string
          ciclo?: number
          created_at?: string
          divida?: number
          extensao_limite?: number | null
          gastos?: number
          id?: string
          is_prepaid?: boolean
          limite_meta?: number
          saldo?: number
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketplace_asset_accounts_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "marketplace_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      marketplace_assets: {
        Row: {
          created_at: string
          currency: string
          id: string
          name: string
          notes: string | null
          platform: string
          price: number
          sort_order: number
          status: string
          updated_at: string
          verified: boolean
          year: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency?: string
          id?: string
          name: string
          notes?: string | null
          platform?: string
          price?: number
          sort_order?: number
          status?: string
          updated_at?: string
          verified?: boolean
          year?: number | null
        }
        Update: {
          created_at?: string
          currency?: string
          id?: string
          name?: string
          notes?: string | null
          platform?: string
          price?: number
          sort_order?: number
          status?: string
          updated_at?: string
          verified?: boolean
          year?: number | null
        }
        Relationships: []
      }
      marketplace_leads: {
        Row: {
          created_at: string
          email: string
          id: string
          name: string
          niche: string | null
          notes: string | null
          referrer: string | null
          scheduled_call_at: string | null
          source: string
          user_agent: string | null
          weekly_investment_usd: number | null
          whatsapp: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          name: string
          niche?: string | null
          notes?: string | null
          referrer?: string | null
          scheduled_call_at?: string | null
          source?: string
          user_agent?: string | null
          weekly_investment_usd?: number | null
          whatsapp: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          name?: string
          niche?: string | null
          notes?: string | null
          referrer?: string | null
          scheduled_call_at?: string | null
          source?: string
          user_agent?: string | null
          weekly_investment_usd?: number | null
          whatsapp?: string
        }
        Relationships: []
      }
      marketplace_orders: {
        Row: {
          amount: number
          created_at: string
          customer_document: string | null
          customer_email: string | null
          customer_name: string | null
          download_released: boolean
          external_reference: string
          id: string
          mercado_pago_order_id: string | null
          mercado_pago_payment_id: string | null
          paid_at: string | null
          product_id: string
          raw_response: Json | null
          status: string
          status_detail: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          customer_document?: string | null
          customer_email?: string | null
          customer_name?: string | null
          download_released?: boolean
          external_reference: string
          id?: string
          mercado_pago_order_id?: string | null
          mercado_pago_payment_id?: string | null
          paid_at?: string | null
          product_id: string
          raw_response?: Json | null
          status?: string
          status_detail?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          customer_document?: string | null
          customer_email?: string | null
          customer_name?: string | null
          download_released?: boolean
          external_reference?: string
          id?: string
          mercado_pago_order_id?: string | null
          mercado_pago_payment_id?: string | null
          paid_at?: string | null
          product_id?: string
          raw_response?: Json | null
          status?: string
          status_detail?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "marketplace_orders_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "marketplace_products"
            referencedColumns: ["id"]
          },
        ]
      }
      marketplace_products: {
        Row: {
          category: string
          created_at: string
          description: string | null
          file_path: string
          id: string
          name: string
          price: number
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          description?: string | null
          file_path: string
          id?: string
          name: string
          price: number
          status?: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          file_path?: string
          id?: string
          name?: string
          price?: number
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      mercadopago_payments: {
        Row: {
          amount: number
          created_at: string
          customer_document: string | null
          customer_email: string | null
          customer_name: string | null
          external_reference: string
          id: string
          mercado_pago_order_id: string | null
          mercado_pago_payment_id: string | null
          paid_at: string | null
          pix_qr_code: string | null
          pix_qr_code_base64: string | null
          pix_ticket_url: string | null
          plan_id: string | null
          product_name: string | null
          raw_response: Json | null
          status: string | null
          status_detail: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          customer_document?: string | null
          customer_email?: string | null
          customer_name?: string | null
          external_reference: string
          id?: string
          mercado_pago_order_id?: string | null
          mercado_pago_payment_id?: string | null
          paid_at?: string | null
          pix_qr_code?: string | null
          pix_qr_code_base64?: string | null
          pix_ticket_url?: string | null
          plan_id?: string | null
          product_name?: string | null
          raw_response?: Json | null
          status?: string | null
          status_detail?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          customer_document?: string | null
          customer_email?: string | null
          customer_name?: string | null
          external_reference?: string
          id?: string
          mercado_pago_order_id?: string | null
          mercado_pago_payment_id?: string | null
          paid_at?: string | null
          pix_qr_code?: string | null
          pix_qr_code_base64?: string | null
          pix_ticket_url?: string | null
          plan_id?: string | null
          product_name?: string | null
          raw_response?: Json | null
          status?: string | null
          status_detail?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      meta_ad_account_assignments: {
        Row: {
          active: boolean | null
          ad_account_id: string
          assigned_at: string
          client_id: string
          effective_from: string
          effective_to: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          ad_account_id: string
          assigned_at?: string
          client_id: string
          effective_from?: string
          effective_to?: string | null
          id?: string
        }
        Update: {
          active?: boolean | null
          ad_account_id?: string
          assigned_at?: string
          client_id?: string
          effective_from?: string
          effective_to?: string | null
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_ad_account_assignments_ad_account_id_fkey"
            columns: ["ad_account_id"]
            isOneToOne: false
            referencedRelation: "meta_ad_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_ad_account_assignments_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_ad_accounts: {
        Row: {
          account_created_time: string | null
          account_status: number | null
          age: number | null
          amount_spent: number | null
          archived_at: string | null
          archived_reason: string | null
          balance: number | null
          billing_cycle: string | null
          bm_id: string | null
          business_country_code: string | null
          business_id: string | null
          business_name: string | null
          created_at: string
          currency: string | null
          disable_reason: number | null
          disable_reason_label: string | null
          funding_source: string | null
          id: string
          last_sync_error_at: string | null
          last_sync_error_attempts: Json | null
          last_sync_error_code: number | null
          last_sync_error_message: string | null
          last_sync_error_source: string | null
          last_synced_at: string | null
          meta_account_id: string
          meta_app_id: string | null
          name: string
          owner_business_id: string | null
          owner_business_name: string | null
          page_count: number | null
          pixel_count: number | null
          raw_json: Json | null
          score: number | null
          score_label: string | null
          shared_with_businesses: Json | null
          spend_cap: number | null
          status: string | null
          timezone_name: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_created_time?: string | null
          account_status?: number | null
          age?: number | null
          amount_spent?: number | null
          archived_at?: string | null
          archived_reason?: string | null
          balance?: number | null
          billing_cycle?: string | null
          bm_id?: string | null
          business_country_code?: string | null
          business_id?: string | null
          business_name?: string | null
          created_at?: string
          currency?: string | null
          disable_reason?: number | null
          disable_reason_label?: string | null
          funding_source?: string | null
          id?: string
          last_sync_error_at?: string | null
          last_sync_error_attempts?: Json | null
          last_sync_error_code?: number | null
          last_sync_error_message?: string | null
          last_sync_error_source?: string | null
          last_synced_at?: string | null
          meta_account_id: string
          meta_app_id?: string | null
          name: string
          owner_business_id?: string | null
          owner_business_name?: string | null
          page_count?: number | null
          pixel_count?: number | null
          raw_json?: Json | null
          score?: number | null
          score_label?: string | null
          shared_with_businesses?: Json | null
          spend_cap?: number | null
          status?: string | null
          timezone_name?: string | null
          updated_at?: string
        }
        Update: {
          account_created_time?: string | null
          account_status?: number | null
          age?: number | null
          amount_spent?: number | null
          archived_at?: string | null
          archived_reason?: string | null
          balance?: number | null
          billing_cycle?: string | null
          bm_id?: string | null
          business_country_code?: string | null
          business_id?: string | null
          business_name?: string | null
          created_at?: string
          currency?: string | null
          disable_reason?: number | null
          disable_reason_label?: string | null
          funding_source?: string | null
          id?: string
          last_sync_error_at?: string | null
          last_sync_error_attempts?: Json | null
          last_sync_error_code?: number | null
          last_sync_error_message?: string | null
          last_sync_error_source?: string | null
          last_synced_at?: string | null
          meta_account_id?: string
          meta_app_id?: string | null
          name?: string
          owner_business_id?: string | null
          owner_business_name?: string | null
          page_count?: number | null
          pixel_count?: number | null
          raw_json?: Json | null
          score?: number | null
          score_label?: string | null
          shared_with_businesses?: Json | null
          spend_cap?: number | null
          status?: string | null
          timezone_name?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_ad_accounts_bm_id_fkey"
            columns: ["bm_id"]
            isOneToOne: false
            referencedRelation: "meta_business_managers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_ad_accounts_meta_app_id_fkey"
            columns: ["meta_app_id"]
            isOneToOne: false
            referencedRelation: "meta_apps"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_ad_insights: {
        Row: {
          actions: Json | null
          ad_account_id: string
          clicks: number | null
          cpc: number | null
          cpm: number | null
          created_at: string
          ctr: number | null
          currency: string | null
          date: string
          fx_rate: number | null
          id: string
          impressions: number | null
          purchases: number | null
          reach: number | null
          revenue: number | null
          spend: number | null
          spend_original: number | null
        }
        ComputedFields: never
        Insert: {
          actions?: Json | null
          ad_account_id: string
          clicks?: number | null
          cpc?: number | null
          cpm?: number | null
          created_at?: string
          ctr?: number | null
          currency?: string | null
          date: string
          fx_rate?: number | null
          id?: string
          impressions?: number | null
          purchases?: number | null
          reach?: number | null
          revenue?: number | null
          spend?: number | null
          spend_original?: number | null
        }
        Update: {
          actions?: Json | null
          ad_account_id?: string
          clicks?: number | null
          cpc?: number | null
          cpm?: number | null
          created_at?: string
          ctr?: number | null
          currency?: string | null
          date?: string
          fx_rate?: number | null
          id?: string
          impressions?: number | null
          purchases?: number | null
          reach?: number | null
          revenue?: number | null
          spend?: number | null
          spend_original?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "meta_ad_insights_ad_account_id_fkey"
            columns: ["ad_account_id"]
            isOneToOne: false
            referencedRelation: "meta_ad_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_ads: {
        Row: {
          ad_account_id: string | null
          created_at: string
          disapproval_reason: string | null
          effective_status: string | null
          id: string
          issues_info: Json | null
          last_synced_at: string | null
          meta_ad_id: string
          name: string
          status: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ad_account_id?: string | null
          created_at?: string
          disapproval_reason?: string | null
          effective_status?: string | null
          id?: string
          issues_info?: Json | null
          last_synced_at?: string | null
          meta_ad_id: string
          name: string
          status?: string | null
          updated_at?: string
        }
        Update: {
          ad_account_id?: string | null
          created_at?: string
          disapproval_reason?: string | null
          effective_status?: string | null
          id?: string
          issues_info?: Json | null
          last_synced_at?: string | null
          meta_ad_id?: string
          name?: string
          status?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_ads_ad_account_id_fkey"
            columns: ["ad_account_id"]
            isOneToOne: false
            referencedRelation: "meta_ad_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_apps: {
        Row: {
          app_id: string
          app_secret: string | null
          created_at: string
          data_access_expires_at: string | null
          id: string
          is_default: boolean
          label: string
          last_used_at: string | null
          last_validated_at: string | null
          notes: string | null
          status: string
          system_user_token: string | null
          token_expires_at: string | null
          token_issued_at: string | null
          token_scopes: string[] | null
          token_type: string | null
          token_user_id: string | null
          updated_at: string
          user_access_token: string | null
          validation_status: Json | null
        }
        ComputedFields: never
        Insert: {
          app_id: string
          app_secret?: string | null
          created_at?: string
          data_access_expires_at?: string | null
          id?: string
          is_default?: boolean
          label: string
          last_used_at?: string | null
          last_validated_at?: string | null
          notes?: string | null
          status?: string
          system_user_token?: string | null
          token_expires_at?: string | null
          token_issued_at?: string | null
          token_scopes?: string[] | null
          token_type?: string | null
          token_user_id?: string | null
          updated_at?: string
          user_access_token?: string | null
          validation_status?: Json | null
        }
        Update: {
          app_id?: string
          app_secret?: string | null
          created_at?: string
          data_access_expires_at?: string | null
          id?: string
          is_default?: boolean
          label?: string
          last_used_at?: string | null
          last_validated_at?: string | null
          notes?: string | null
          status?: string
          system_user_token?: string | null
          token_expires_at?: string | null
          token_issued_at?: string | null
          token_scopes?: string[] | null
          token_type?: string | null
          token_user_id?: string | null
          updated_at?: string
          user_access_token?: string | null
          validation_status?: Json | null
        }
        Relationships: []
      }
      meta_blocked_accounts_log: {
        Row: {
          ad_account_id: string
          client_id: string | null
          detected_at: string
          event_type: string
          id: string
          reason: string | null
          resolved_at: string | null
        }
        ComputedFields: never
        Insert: {
          ad_account_id: string
          client_id?: string | null
          detected_at?: string
          event_type: string
          id?: string
          reason?: string | null
          resolved_at?: string | null
        }
        Update: {
          ad_account_id?: string
          client_id?: string | null
          detected_at?: string
          event_type?: string
          id?: string
          reason?: string | null
          resolved_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meta_blocked_accounts_log_ad_account_id_fkey"
            columns: ["ad_account_id"]
            isOneToOne: false
            referencedRelation: "meta_ad_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_blocked_accounts_log_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_business_managers: {
        Row: {
          account_count: number | null
          created_at: string
          id: string
          is_disabled: boolean | null
          last_synced_at: string | null
          meta_app_id: string | null
          meta_bm_id: string
          name: string
          page_count: number | null
          pixel_count: number | null
          primary_page: string | null
          status: string | null
          updated_at: string
          verification_status: string | null
        }
        ComputedFields: never
        Insert: {
          account_count?: number | null
          created_at?: string
          id?: string
          is_disabled?: boolean | null
          last_synced_at?: string | null
          meta_app_id?: string | null
          meta_bm_id: string
          name: string
          page_count?: number | null
          pixel_count?: number | null
          primary_page?: string | null
          status?: string | null
          updated_at?: string
          verification_status?: string | null
        }
        Update: {
          account_count?: number | null
          created_at?: string
          id?: string
          is_disabled?: boolean | null
          last_synced_at?: string | null
          meta_app_id?: string | null
          meta_bm_id?: string
          name?: string
          page_count?: number | null
          pixel_count?: number | null
          primary_page?: string | null
          status?: string | null
          updated_at?: string
          verification_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meta_business_managers_meta_app_id_fkey"
            columns: ["meta_app_id"]
            isOneToOne: false
            referencedRelation: "meta_apps"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_critical_events: {
        Row: {
          ad_account_id: string | null
          bm_id: string | null
          client_id: string | null
          created_at: string
          details: Json | null
          detected_at: string
          dispatch_log_id: string | null
          entity_meta_id: string
          entity_name: string | null
          entity_type: string
          event_type: string
          id: string
          notified_at: string | null
          notify_status: string
          reason: string | null
          severity: string
        }
        ComputedFields: never
        Insert: {
          ad_account_id?: string | null
          bm_id?: string | null
          client_id?: string | null
          created_at?: string
          details?: Json | null
          detected_at?: string
          dispatch_log_id?: string | null
          entity_meta_id: string
          entity_name?: string | null
          entity_type: string
          event_type: string
          id?: string
          notified_at?: string | null
          notify_status?: string
          reason?: string | null
          severity?: string
        }
        Update: {
          ad_account_id?: string | null
          bm_id?: string | null
          client_id?: string | null
          created_at?: string
          details?: Json | null
          detected_at?: string
          dispatch_log_id?: string | null
          entity_meta_id?: string
          entity_name?: string | null
          entity_type?: string
          event_type?: string
          id?: string
          notified_at?: string | null
          notify_status?: string
          reason?: string | null
          severity?: string
        }
        Relationships: []
      }
      meta_diagnostics_log: {
        Row: {
          created_at: string
          endpoint: string | null
          fb_error: Json | null
          http_status: number | null
          id: string
          logs: Json | null
          meta_app_id: string | null
          operation: string
          summary: Json | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          endpoint?: string | null
          fb_error?: Json | null
          http_status?: number | null
          id?: string
          logs?: Json | null
          meta_app_id?: string | null
          operation: string
          summary?: Json | null
        }
        Update: {
          created_at?: string
          endpoint?: string | null
          fb_error?: Json | null
          http_status?: number | null
          id?: string
          logs?: Json | null
          meta_app_id?: string | null
          operation?: string
          summary?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "meta_diagnostics_log_meta_app_id_fkey"
            columns: ["meta_app_id"]
            isOneToOne: false
            referencedRelation: "meta_apps"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_page_assignments: {
        Row: {
          active: boolean
          assigned_at: string
          client_id: string
          id: string
          page_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          assigned_at?: string
          client_id: string
          id?: string
          page_id: string
        }
        Update: {
          active?: boolean
          assigned_at?: string
          client_id?: string
          id?: string
          page_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_page_assignments_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_page_assignments_page_id_fkey"
            columns: ["page_id"]
            isOneToOne: false
            referencedRelation: "meta_pages"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_pages: {
        Row: {
          bm_id: string | null
          category: string | null
          created_at: string
          created_time: string | null
          fan_count: number | null
          followers_count: number | null
          id: string
          is_published: boolean | null
          is_restricted: boolean | null
          last_synced_at: string | null
          meta_app_id: string | null
          meta_page_id: string
          name: string
          picture_url: string | null
          status: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bm_id?: string | null
          category?: string | null
          created_at?: string
          created_time?: string | null
          fan_count?: number | null
          followers_count?: number | null
          id?: string
          is_published?: boolean | null
          is_restricted?: boolean | null
          last_synced_at?: string | null
          meta_app_id?: string | null
          meta_page_id: string
          name: string
          picture_url?: string | null
          status?: string | null
          updated_at?: string
        }
        Update: {
          bm_id?: string | null
          category?: string | null
          created_at?: string
          created_time?: string | null
          fan_count?: number | null
          followers_count?: number | null
          id?: string
          is_published?: boolean | null
          is_restricted?: boolean | null
          last_synced_at?: string | null
          meta_app_id?: string | null
          meta_page_id?: string
          name?: string
          picture_url?: string | null
          status?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_pages_bm_id_fkey"
            columns: ["bm_id"]
            isOneToOne: false
            referencedRelation: "meta_business_managers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_pages_meta_app_id_fkey"
            columns: ["meta_app_id"]
            isOneToOne: false
            referencedRelation: "meta_apps"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_sync_jobs: {
        Row: {
          created_at: string
          errors: NonNullable<Json>
          finished_at: string | null
          id: string
          kind: string
          message: string | null
          progress_current: number
          progress_total: number
          started_at: string | null
          status: string
          synced_count: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          errors?: NonNullable<Json>
          finished_at?: string | null
          id?: string
          kind: string
          message?: string | null
          progress_current?: number
          progress_total?: number
          started_at?: string | null
          status?: string
          synced_count?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          errors?: NonNullable<Json>
          finished_at?: string | null
          id?: string
          kind?: string
          message?: string | null
          progress_current?: number
          progress_total?: number
          started_at?: string | null
          status?: string
          synced_count?: number
          updated_at?: string
        }
        Relationships: []
      }
      meta_user_whitelist: {
        Row: {
          backup_id: string | null
          created_at: string
          created_by: string | null
          display_name: string
          id: string
          meta_user_id: string
          meta_user_kind: string | null
          notes: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          backup_id?: string | null
          created_at?: string
          created_by?: string | null
          display_name: string
          id?: string
          meta_user_id: string
          meta_user_kind?: string | null
          notes?: string | null
          updated_at?: string
        }
        Update: {
          backup_id?: string | null
          created_at?: string
          created_by?: string | null
          display_name?: string
          id?: string
          meta_user_id?: string
          meta_user_kind?: string | null
          notes?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_user_whitelist_backup_id_fkey"
            columns: ["backup_id"]
            isOneToOne: false
            referencedRelation: "bm_backups"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_preferences: {
        Row: {
          asset_id: string
          asset_type: string
          channel: string
          created_at: string
          enabled: boolean
          event_type: string
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          asset_id?: string
          asset_type?: string
          channel: string
          created_at?: string
          enabled?: boolean
          event_type: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          asset_id?: string
          asset_type?: string
          channel?: string
          created_at?: string
          enabled?: boolean
          event_type?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notification_states: {
        Row: {
          created_at: string
          id: string
          notification_id: string
          state: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          notification_id: string
          state: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          notification_id?: string
          state?: string
          user_id?: string
        }
        Relationships: []
      }
      order_deliveries: {
        Row: {
          created_at: string
          delivered_at: string
          delivered_by: string | null
          delivery_mode: string
          id: string
          order_id: string
          order_item_id: string | null
          payload: NonNullable<Json>
          product_id: string
          stock_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          delivered_at?: string
          delivered_by?: string | null
          delivery_mode?: string
          id?: string
          order_id: string
          order_item_id?: string | null
          payload?: NonNullable<Json>
          product_id: string
          stock_id?: string | null
        }
        Update: {
          created_at?: string
          delivered_at?: string
          delivered_by?: string | null
          delivery_mode?: string
          id?: string
          order_id?: string
          order_item_id?: string | null
          payload?: NonNullable<Json>
          product_id?: string
          stock_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_deliveries_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_deliveries_order_item_id_fkey"
            columns: ["order_item_id"]
            isOneToOne: false
            referencedRelation: "order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_deliveries_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_deliveries_stock_id_fkey"
            columns: ["stock_id"]
            isOneToOne: false
            referencedRelation: "product_stock"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          cost_snapshot: number
          created_at: string
          id: string
          order_id: string
          product_id: string
          product_name_snapshot: string | null
          quantity: number
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          cost_snapshot?: number
          created_at?: string
          id?: string
          order_id: string
          product_id: string
          product_name_snapshot?: string | null
          quantity?: number
          unit_price?: number
        }
        Update: {
          cost_snapshot?: number
          created_at?: string
          id?: string
          order_id?: string
          product_id?: string
          product_name_snapshot?: string | null
          quantity?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          client_id: string
          created_at: string
          delivered_at: string | null
          delivery_mode: string
          id: string
          notes: string | null
          paid_at: string | null
          status: string
          total: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          delivered_at?: string | null
          delivery_mode?: string
          id?: string
          notes?: string | null
          paid_at?: string | null
          status?: string
          total?: number
          updated_at?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          delivered_at?: string | null
          delivery_mode?: string
          id?: string
          notes?: string | null
          paid_at?: string | null
          status?: string
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_banners: {
        Row: {
          active: boolean
          created_at: string
          created_by: string | null
          cta_label: string | null
          description: string | null
          id: string
          image_url: string
          link_url: string | null
          placement: string
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          cta_label?: string | null
          description?: string | null
          id?: string
          image_url: string
          link_url?: string | null
          placement?: string
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          cta_label?: string | null
          description?: string | null
          id?: string
          image_url?: string
          link_url?: string | null
          placement?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      partner_commissions: {
        Row: {
          amount: number
          base_amount: number
          client_id: string
          created_at: string
          id: string
          note: string | null
          paid_at: string | null
          partner_id: string
          pct_applied: number
          source_commission_id: string | null
          status: string
          transaction_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          base_amount?: number
          client_id: string
          created_at?: string
          id?: string
          note?: string | null
          paid_at?: string | null
          partner_id: string
          pct_applied?: number
          source_commission_id?: string | null
          status?: string
          transaction_id?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          base_amount?: number
          client_id?: string
          created_at?: string
          id?: string
          note?: string | null
          paid_at?: string | null
          partner_id?: string
          pct_applied?: number
          source_commission_id?: string | null
          status?: string
          transaction_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_commissions_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_commissions_source_commission_id_fkey"
            columns: ["source_commission_id"]
            isOneToOne: false
            referencedRelation: "commissions"
            referencedColumns: ["id"]
          },
        ]
      }
      partners: {
        Row: {
          auth_user_id: string | null
          commission_pct: number
          created_at: string
          email: string
          id: string
          name: string
          notes: string | null
          pix_key: string | null
          preferred_language: string | null
          status: string
          updated_at: string
          whatsapp_phone: string | null
        }
        ComputedFields: never
        Insert: {
          auth_user_id?: string | null
          commission_pct?: number
          created_at?: string
          email: string
          id?: string
          name: string
          notes?: string | null
          pix_key?: string | null
          preferred_language?: string | null
          status?: string
          updated_at?: string
          whatsapp_phone?: string | null
        }
        Update: {
          auth_user_id?: string | null
          commission_pct?: number
          created_at?: string
          email?: string
          id?: string
          name?: string
          notes?: string | null
          pix_key?: string | null
          preferred_language?: string | null
          status?: string
          updated_at?: string
          whatsapp_phone?: string | null
        }
        Relationships: []
      }
      payment_admin_actions: {
        Row: {
          action: string
          created_at: string
          id: string
          new_state: Json | null
          performed_by: string | null
          performed_by_email: string | null
          previous_state: Json | null
          reason: string | null
          result: Json | null
          target_id: string
          target_type: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          id?: string
          new_state?: Json | null
          performed_by?: string | null
          performed_by_email?: string | null
          previous_state?: Json | null
          reason?: string | null
          result?: Json | null
          target_id: string
          target_type: string
        }
        Update: {
          action?: string
          created_at?: string
          id?: string
          new_state?: Json | null
          performed_by?: string | null
          performed_by_email?: string | null
          previous_state?: Json | null
          reason?: string | null
          result?: Json | null
          target_id?: string
          target_type?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount: number
          br_code: string | null
          charge_id: string | null
          correlation_id: string | null
          created_at: string
          expires_at: string | null
          id: string
          order_id: string
          paid_at: string | null
          provider: string
          qr_code: string | null
          raw_webhook: Json | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          br_code?: string | null
          charge_id?: string | null
          correlation_id?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          order_id: string
          paid_at?: string | null
          provider?: string
          qr_code?: string | null
          raw_webhook?: Json | null
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          br_code?: string | null
          charge_id?: string | null
          correlation_id?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          order_id?: string
          paid_at?: string | null
          provider?: string
          qr_code?: string | null
          raw_webhook?: Json | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      product_stock: {
        Row: {
          created_at: string
          delivered_at: string | null
          id: string
          notes: string | null
          order_id: string | null
          payload: NonNullable<Json>
          product_id: string
          reserved_until: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          delivered_at?: string | null
          id?: string
          notes?: string | null
          order_id?: string | null
          payload?: NonNullable<Json>
          product_id: string
          reserved_until?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          delivered_at?: string | null
          id?: string
          notes?: string | null
          order_id?: string | null
          payload?: NonNullable<Json>
          product_id?: string
          reserved_until?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_stock_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          active: boolean
          category: string
          cost_price: number
          country: string | null
          created_at: string
          description: string | null
          discount_price: number | null
          id: string
          image_url: string | null
          is_featured: boolean
          is_new: boolean
          name: string
          sale_price: number
          slug: string
          sort_order: number
          subcategory: string | null
          tags: string[] | null
          updated_at: string
          warranty_terms: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category: string
          cost_price?: number
          country?: string | null
          created_at?: string
          description?: string | null
          discount_price?: number | null
          id?: string
          image_url?: string | null
          is_featured?: boolean
          is_new?: boolean
          name: string
          sale_price?: number
          slug: string
          sort_order?: number
          subcategory?: string | null
          tags?: string[] | null
          updated_at?: string
          warranty_terms?: string | null
        }
        Update: {
          active?: boolean
          category?: string
          cost_price?: number
          country?: string | null
          created_at?: string
          description?: string | null
          discount_price?: number | null
          id?: string
          image_url?: string | null
          is_featured?: boolean
          is_new?: boolean
          name?: string
          sale_price?: number
          slug?: string
          sort_order?: number
          subcategory?: string | null
          tags?: string[] | null
          updated_at?: string
          warranty_terms?: string | null
        }
        Relationships: []
      }
      referral_alerts: {
        Row: {
          created_at: string
          emailed_at: string | null
          estimated_amount: number
          id: string
          kind: string
          milestone_index: number
          progress_pct: number
          read_at: string | null
          referred_client_id: string | null
          referrer_client_id: string
          remaining_amount: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emailed_at?: string | null
          estimated_amount?: number
          id?: string
          kind: string
          milestone_index: number
          progress_pct?: number
          read_at?: string | null
          referred_client_id?: string | null
          referrer_client_id: string
          remaining_amount?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          emailed_at?: string | null
          estimated_amount?: number
          id?: string
          kind?: string
          milestone_index?: number
          progress_pct?: number
          read_at?: string | null
          referred_client_id?: string | null
          referrer_client_id?: string
          remaining_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "referral_alerts_referred_client_id_fkey"
            columns: ["referred_client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referral_alerts_referrer_client_id_fkey"
            columns: ["referrer_client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      referral_credits: {
        Row: {
          amount: number
          applied_at: string | null
          created_at: string
          id: string
          milestone_index: number | null
          note: string | null
          referred_client_id: string | null
          referrer_client_id: string
          status: string
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          applied_at?: string | null
          created_at?: string
          id?: string
          milestone_index?: number | null
          note?: string | null
          referred_client_id?: string | null
          referrer_client_id: string
          status?: string
          type: string
          updated_at?: string
        }
        Update: {
          amount?: number
          applied_at?: string | null
          created_at?: string
          id?: string
          milestone_index?: number | null
          note?: string | null
          referred_client_id?: string | null
          referrer_client_id?: string
          status?: string
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "referral_credits_referred_client_id_fkey"
            columns: ["referred_client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referral_credits_referrer_client_id_fkey"
            columns: ["referrer_client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_bm_stock: {
        Row: {
          added_at: string
          bm_id: string
          buyer: string | null
          created_at: string
          id: string
          notes: string | null
          sold_at: string | null
          sold_price: number | null
          status: string
          stock_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          added_at?: string
          bm_id: string
          buyer?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          sold_at?: string | null
          sold_price?: number | null
          status?: string
          stock_id: string
          updated_at?: string
        }
        Update: {
          added_at?: string
          bm_id?: string
          buyer?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          sold_at?: string | null
          sold_price?: number | null
          status?: string
          stock_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sales_bm_stock_bm_id_fkey"
            columns: ["bm_id"]
            isOneToOne: false
            referencedRelation: "meta_business_managers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_bm_stock_stock_id_fkey"
            columns: ["stock_id"]
            isOneToOne: false
            referencedRelation: "sales_stocks"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_stocks: {
        Row: {
          created_at: string
          id: string
          kind: string
          meta_app_id: string | null
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind: string
          meta_app_id?: string | null
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          meta_app_id?: string | null
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sales_stocks_meta_app_id_fkey"
            columns: ["meta_app_id"]
            isOneToOne: false
            referencedRelation: "meta_apps"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers: {
        Row: {
          created_at: string
          id: string
          name: string
          note: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          note?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          note?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      support_chat_messages: {
        Row: {
          client_id: string
          content: string
          created_at: string
          id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          content: string
          created_at?: string
          id?: string
          role: string
          user_id: string
        }
        Update: {
          client_id?: string
          content?: string
          created_at?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_chat_messages_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      support_requests: {
        Row: {
          agency_bm_id: string | null
          agency_client_id: string | null
          agency_notes: string | null
          assigned_to: string | null
          bm_meta_id: string | null
          client_id: string
          created_at: string
          description: string | null
          forwarded_by: string | null
          forwarded_to_adscale_at: string | null
          id: string
          page_names: string[] | null
          quantity: number
          request_type: string
          resolved_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agency_bm_id?: string | null
          agency_client_id?: string | null
          agency_notes?: string | null
          assigned_to?: string | null
          bm_meta_id?: string | null
          client_id: string
          created_at?: string
          description?: string | null
          forwarded_by?: string | null
          forwarded_to_adscale_at?: string | null
          id?: string
          page_names?: string[] | null
          quantity?: number
          request_type: string
          resolved_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          agency_bm_id?: string | null
          agency_client_id?: string | null
          agency_notes?: string | null
          assigned_to?: string | null
          bm_meta_id?: string | null
          client_id?: string
          created_at?: string
          description?: string | null
          forwarded_by?: string | null
          forwarded_to_adscale_at?: string | null
          id?: string
          page_names?: string[] | null
          quantity?: number
          request_type?: string
          resolved_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_requests_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      support_settings: {
        Row: {
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      support_users: {
        Row: {
          auth_user_id: string | null
          created_at: string
          email: string
          id: string
          name: string
          permissions: string[] | null
          preferred_language: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_user_id?: string | null
          created_at?: string
          email: string
          id?: string
          name: string
          permissions?: string[] | null
          preferred_language?: string | null
          updated_at?: string
        }
        Update: {
          auth_user_id?: string | null
          created_at?: string
          email?: string
          id?: string
          name?: string
          permissions?: string[] | null
          preferred_language?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      terms_download_log: {
        Row: {
          acceptance_id: string | null
          action: string
          auth_user_id: string | null
          client_id: string | null
          created_at: string
          email: string | null
          format: string
          id: string
          ip_address: string | null
          language: string
          terms_version: string
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          acceptance_id?: string | null
          action?: string
          auth_user_id?: string | null
          client_id?: string | null
          created_at?: string
          email?: string | null
          format?: string
          id?: string
          ip_address?: string | null
          language?: string
          terms_version: string
          user_agent?: string | null
        }
        Update: {
          acceptance_id?: string | null
          action?: string
          auth_user_id?: string | null
          client_id?: string | null
          created_at?: string
          email?: string | null
          format?: string
          id?: string
          ip_address?: string | null
          language?: string
          terms_version?: string
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "terms_download_log_acceptance_id_fkey"
            columns: ["acceptance_id"]
            isOneToOne: false
            referencedRelation: "client_terms_acceptances"
            referencedColumns: ["id"]
          },
        ]
      }
      terms_versions: {
        Row: {
          content_en: string | null
          content_pt: string
          created_at: string
          label: string | null
          updated_at: string
          version: string
        }
        ComputedFields: never
        Insert: {
          content_en?: string | null
          content_pt: string
          created_at?: string
          label?: string | null
          updated_at?: string
          version: string
        }
        Update: {
          content_en?: string | null
          content_pt?: string
          created_at?: string
          label?: string | null
          updated_at?: string
          version?: string
        }
        Relationships: []
      }
      tracking_pixels: {
        Row: {
          created_at: string
          enabled: boolean
          extra: NonNullable<Json>
          id: string
          pixel_id: string
          provider: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enabled?: boolean
          extra?: NonNullable<Json>
          id?: string
          pixel_id: string
          provider: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          extra?: NonNullable<Json>
          id?: string
          pixel_id?: string
          provider?: string
          updated_at?: string
        }
        Relationships: []
      }
      transaction_history: {
        Row: {
          action: string
          changed_by: string | null
          changed_by_email: string | null
          changes: NonNullable<Json>
          created_at: string
          id: string
          transaction_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          changed_by?: string | null
          changed_by_email?: string | null
          changes?: NonNullable<Json>
          created_at?: string
          id?: string
          transaction_id: string
        }
        Update: {
          action?: string
          changed_by?: string | null
          changed_by_email?: string | null
          changes?: NonNullable<Json>
          created_at?: string
          id?: string
          transaction_id?: string
        }
        Relationships: []
      }
      transactions: {
        Row: {
          account_id: string | null
          amount: number
          category: string
          client_id: string | null
          created_at: string
          custo_produto: number | null
          date: string
          description: string
          destination_account_id: string | null
          due_date: string | null
          id: string
          notes: string | null
          paid_at: string | null
          payment_method: string | null
          quantidade: number
          related_transaction_id: string | null
          source_id: string | null
          source_type: string | null
          status: string
          subcategory: string | null
          supplier_id: string | null
          type: string
          updated_at: string | null
          valor_venda: number | null
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          amount: number
          category?: string
          client_id?: string | null
          created_at?: string
          custo_produto?: number | null
          date: string
          description: string
          destination_account_id?: string | null
          due_date?: string | null
          id?: string
          notes?: string | null
          paid_at?: string | null
          payment_method?: string | null
          quantidade?: number
          related_transaction_id?: string | null
          source_id?: string | null
          source_type?: string | null
          status?: string
          subcategory?: string | null
          supplier_id?: string | null
          type?: string
          updated_at?: string | null
          valor_venda?: number | null
        }
        Update: {
          account_id?: string | null
          amount?: number
          category?: string
          client_id?: string | null
          created_at?: string
          custo_produto?: number | null
          date?: string
          description?: string
          destination_account_id?: string | null
          due_date?: string | null
          id?: string
          notes?: string | null
          paid_at?: string | null
          payment_method?: string | null
          quantidade?: number
          related_transaction_id?: string | null
          source_id?: string | null
          source_type?: string | null
          status?: string
          subcategory?: string | null
          supplier_id?: string | null
          type?: string
          updated_at?: string | null
          valor_venda?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "transactions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "financial_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_destination_account_id_fkey"
            columns: ["destination_account_id"]
            isOneToOne: false
            referencedRelation: "financial_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_related_transaction_id_fkey"
            columns: ["related_transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      user_preferences: {
        Row: {
          created_at: string
          preferred_language: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          preferred_language?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          preferred_language?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      wallet_deposits: {
        Row: {
          amount: number
          created_at: string
          credited_at: string | null
          external_reference: string
          id: string
          mercado_pago_order_id: string | null
          mercado_pago_payment_id: string | null
          pix_qr_code: string | null
          pix_qr_code_base64: string | null
          pix_ticket_url: string | null
          raw_response: Json | null
          status: string
          status_detail: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          credited_at?: string | null
          external_reference: string
          id?: string
          mercado_pago_order_id?: string | null
          mercado_pago_payment_id?: string | null
          pix_qr_code?: string | null
          pix_qr_code_base64?: string | null
          pix_ticket_url?: string | null
          raw_response?: Json | null
          status?: string
          status_detail?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          credited_at?: string | null
          external_reference?: string
          id?: string
          mercado_pago_order_id?: string | null
          mercado_pago_payment_id?: string | null
          pix_qr_code?: string | null
          pix_qr_code_base64?: string | null
          pix_ticket_url?: string | null
          raw_response?: Json | null
          status?: string
          status_detail?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      wallet_transactions: {
        Row: {
          amount: number
          balance_after: number
          created_at: string
          description: string | null
          id: string
          metadata: Json | null
          reference_id: string | null
          reference_type: string | null
          status: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          balance_after: number
          created_at?: string
          description?: string | null
          id?: string
          metadata?: Json | null
          reference_id?: string | null
          reference_type?: string | null
          status?: string
          type: string
          user_id: string
        }
        Update: {
          amount?: number
          balance_after?: number
          created_at?: string
          description?: string | null
          id?: string
          metadata?: Json | null
          reference_id?: string | null
          reference_type?: string | null
          status?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      wallets: {
        Row: {
          balance: number
          created_at: string
          currency: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          created_at?: string
          currency?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          created_at?: string
          currency?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      webhook_events: {
        Row: {
          created_at: string
          data_id: string | null
          event_key: string
          external_reference: string | null
          headers: Json | null
          http_status: number | null
          id: string
          payload: Json | null
          provider: string
          request_id: string | null
          response: Json | null
          signature_valid: boolean | null
          status: string | null
          topic: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data_id?: string | null
          event_key: string
          external_reference?: string | null
          headers?: Json | null
          http_status?: number | null
          id?: string
          payload?: Json | null
          provider?: string
          request_id?: string | null
          response?: Json | null
          signature_valid?: boolean | null
          status?: string | null
          topic?: string | null
        }
        Update: {
          created_at?: string
          data_id?: string | null
          event_key?: string
          external_reference?: string | null
          headers?: Json | null
          http_status?: number | null
          id?: string
          payload?: Json | null
          provider?: string
          request_id?: string | null
          response?: Json | null
          signature_valid?: boolean | null
          status?: string | null
          topic?: string | null
        }
        Relationships: []
      }
      whatsapp_dispatch_log: {
        Row: {
          billing_id: string | null
          client_id: string | null
          created_at: string
          error: string | null
          http_status: number | null
          id: string
          payload: Json | null
          phone: string | null
          response: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          billing_id?: string | null
          client_id?: string | null
          created_at?: string
          error?: string | null
          http_status?: number | null
          id?: string
          payload?: Json | null
          phone?: string | null
          response?: string | null
          status: string
        }
        Update: {
          billing_id?: string | null
          client_id?: string | null
          created_at?: string
          error?: string | null
          http_status?: number | null
          id?: string
          payload?: Json | null
          phone?: string | null
          response?: string | null
          status?: string
        }
        Relationships: []
      }
    }
    Views: {
      marketplace_asset_accounts_public: {
        Row: {
          account_number: number | null
          asset_id: string | null
          created_at: string | null
          id: string | null
          is_prepaid: boolean | null
          status: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "marketplace_asset_accounts_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "marketplace_assets"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      agency_can: { Args: { _agency: string; _perm: string }; Returns: boolean }
      agency_can_any: {
        Args: { _agency: string; _perms: string[] }
        Returns: boolean
      }
      agency_handle_support_request: {
        Args: {
          _agency_bm_id: string
          _agency_notes: string
          _forward: boolean
          _id: string
          _status: string
        }
        Returns: Json
      }
      agency_member_agency_ids: {
        Args: { _perms: string[] }
        Returns: string[]
      }
      agency_visible_ad_account_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      agency_visible_client_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      award_referral_milestones: {
        Args: { _client_id: string }
        Returns: undefined
      }
      credit_wallet_from_deposit: {
        Args: {
          _external_reference: string
          _mp_payment_id: string
          _raw: Json
        }
        Returns: Json
      }
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      detect_referral_milestone_alerts: {
        Args: { _threshold_pct?: number }
        Returns: number
      }
      email_queue_dispatch: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      generate_referral_code: { Args: { _seed: string }; Returns: string }
      get_agencies_overview: { Args: { _week_start: string }; Returns: Json }
      get_agency_branding: {
        Args: { _key: string }
        Returns: {
          agency_client_id: string
          brand_name: string
          favicon_url: string
          logo_url: string
          primary_color: string
          site_title: string
          slug: string
        }[]
      }
      get_agency_linked_accounts: {
        Args: { _client_id: string }
        Returns: {
          ad_account_id: string
          linked_at: string
        }[]
      }
      get_agency_signup_terms: {
        Args: { _key: string }
        Returns: {
          agency_client_id: string
          brand_name: string
          terms_en: string
          terms_pt: string
          terms_version: string
        }[]
      }
      get_agency_week_summary: {
        Args: { _agency: string; _week_start: string }
        Returns: Json
      }
      get_client_agency_branding: {
        Args: { _client_id: string }
        Returns: {
          agency_client_id: string
          brand_name: string
          favicon_url: string
          logo_url: string
          primary_color: string
          site_title: string
          slug: string
          support_whatsapp: string
        }[]
      }
      get_my_agency_membership: {
        Args: Record<PropertyKey, never>
        Returns: {
          agency_client_id: string
          agency_name: string
          is_agency: boolean
          member_name: string
          permissions: string[]
        }[]
      }
      get_order_delivery_payload: {
        Args: { _delivery_id: string }
        Returns: Json
      }
      get_product_costs: {
        Args: Record<PropertyKey, never>
        Returns: {
          cost_price: number
          id: string
        }[]
      }
      get_referral_statement: { Args: { _client_id?: string }; Returns: Json }
      get_referral_summary: { Args: { _client_id?: string }; Returns: Json }
      get_staff_client_directory: {
        Args: Record<PropertyKey, never>
        Returns: {
          company_name: string
          id: string
          name: string
        }[]
      }
      get_staff_dashboard_clients: {
        Args: Record<PropertyKey, never>
        Returns: {
          ad_accounts: number
          client_type: string
          company_name: string
          id: string
          name: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_agency_owner: { Args: { _agency: string }; Returns: boolean }
      is_staff: { Args: Record<PropertyKey, never>; Returns: boolean }
      mark_overdue_transactions: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      meta_cleanup_missing_accounts: {
        Args: { _archive_days?: number; _delete_days?: number }
        Returns: Json
      }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      purchase_with_wallet: {
        Args: { _product_id: string; _quantity?: number }
        Returns: Json
      }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
      reserve_stock: {
        Args: { _order_id: string; _product_id: string; _qty: number }
        Returns: {
          created_at: string
          delivered_at: string | null
          id: string
          notes: string | null
          order_id: string | null
          payload: NonNullable<Json>
          product_id: string
          reserved_until: string | null
          status: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "product_stock"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      settle_invoice_payment: {
        Args: { _invoice_id: string; _mp_payment_id?: string; _raw?: Json }
        Returns: Json
      }
      staff_has_perm: { Args: { _perms: string[] }; Returns: boolean }
      upsert_deposit_finance: {
        Args: { _deposit_id: string; _status: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role:
        | "admin"
        | "support"
        | "client"
        | "partner"
        | "marketplace_client"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "support", "client", "partner", "marketplace_client"],
    },
  },
} as const
