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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      arcade_tickets: {
        Row: {
          earned_at: string
          game: string | null
          household_id: string
          id: string
          kid_id: string
          streak_reward_id: string | null
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          earned_at?: string
          game?: string | null
          household_id: string
          id?: string
          kid_id: string
          streak_reward_id?: string | null
          used_at?: string | null
        }
        Update: {
          earned_at?: string
          game?: string | null
          household_id?: string
          id?: string
          kid_id?: string
          streak_reward_id?: string | null
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "arcade_tickets_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "arcade_tickets_kid_id_household_id_fkey"
            columns: ["kid_id", "household_id"]
            isOneToOne: false
            referencedRelation: "kid_balances"
            referencedColumns: ["kid_id", "household_id"]
          },
          {
            foreignKeyName: "arcade_tickets_kid_id_household_id_fkey"
            columns: ["kid_id", "household_id"]
            isOneToOne: false
            referencedRelation: "kids"
            referencedColumns: ["id", "household_id"]
          },
          {
            foreignKeyName: "arcade_tickets_streak_reward_id_household_id_fkey"
            columns: ["streak_reward_id", "household_id"]
            isOneToOne: false
            referencedRelation: "streak_rewards"
            referencedColumns: ["id", "household_id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          data: Json | null
          household_id: string
          id: number
          subject_id: string | null
          subject_type: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          data?: Json | null
          household_id: string
          id?: never
          subject_id?: string | null
          subject_type?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          data?: Json | null
          household_id?: string
          id?: never
          subject_id?: string | null
          subject_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      completions: {
        Row: {
          completed_on: string
          created_at: string
          decided_at: string | null
          decided_by: string | null
          household_id: string
          id: string
          kid_id: string
          kind: Database["public"]["Enums"]["completion_kind"]
          name: string
          note: string | null
          period_key: string | null
          points: number | null
          status: Database["public"]["Enums"]["completion_status"]
          submitted_by: string | null
          task_id: string | null
        }
        ComputedFields: never
        Insert: {
          completed_on: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          household_id: string
          id?: string
          kid_id: string
          kind: Database["public"]["Enums"]["completion_kind"]
          name: string
          note?: string | null
          period_key?: string | null
          points?: number | null
          status?: Database["public"]["Enums"]["completion_status"]
          submitted_by?: string | null
          task_id?: string | null
        }
        Update: {
          completed_on?: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          household_id?: string
          id?: string
          kid_id?: string
          kind?: Database["public"]["Enums"]["completion_kind"]
          name?: string
          note?: string | null
          period_key?: string | null
          points?: number | null
          status?: Database["public"]["Enums"]["completion_status"]
          submitted_by?: string | null
          task_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "completions_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "completions_kid_id_household_id_fkey"
            columns: ["kid_id", "household_id"]
            isOneToOne: false
            referencedRelation: "kid_balances"
            referencedColumns: ["kid_id", "household_id"]
          },
          {
            foreignKeyName: "completions_kid_id_household_id_fkey"
            columns: ["kid_id", "household_id"]
            isOneToOne: false
            referencedRelation: "kids"
            referencedColumns: ["id", "household_id"]
          },
          {
            foreignKeyName: "completions_task_id_household_id_fkey"
            columns: ["task_id", "household_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id", "household_id"]
          },
        ]
      }
      entitlements: {
        Row: {
          current_period_end: string | null
          external_ref: string | null
          household_id: string
          plan: string
          source: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          current_period_end?: string | null
          external_ref?: string | null
          household_id: string
          plan?: string
          source?: string
          status?: string
          updated_at?: string
        }
        Update: {
          current_period_end?: string | null
          external_ref?: string | null
          household_id?: string
          plan?: string
          source?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "entitlements_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: true
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      game_scores: {
        Row: {
          created_at: string
          game: string
          household_id: string
          id: string
          initials: string | null
          kid_id: string | null
          score: number
          ticket_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          game: string
          household_id: string
          id?: string
          initials?: string | null
          kid_id?: string | null
          score: number
          ticket_id?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          game?: string
          household_id?: string
          id?: string
          initials?: string | null
          kid_id?: string | null
          score?: number
          ticket_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "game_scores_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_scores_kid_id_household_id_fkey"
            columns: ["kid_id", "household_id"]
            isOneToOne: false
            referencedRelation: "kid_balances"
            referencedColumns: ["kid_id", "household_id"]
          },
          {
            foreignKeyName: "game_scores_kid_id_household_id_fkey"
            columns: ["kid_id", "household_id"]
            isOneToOne: false
            referencedRelation: "kids"
            referencedColumns: ["id", "household_id"]
          },
        ]
      }
      goal_milestones: {
        Row: {
          emoji: string | null
          goal_id: string
          household_id: string
          id: string
          name: string
          points: number
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          emoji?: string | null
          goal_id: string
          household_id: string
          id?: string
          name: string
          points: number
          sort_order?: number
        }
        Update: {
          emoji?: string | null
          goal_id?: string
          household_id?: string
          id?: string
          name?: string
          points?: number
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "goal_milestones_goal_id_household_id_fkey"
            columns: ["goal_id", "household_id"]
            isOneToOne: false
            referencedRelation: "goal_progress"
            referencedColumns: ["goal_id", "household_id"]
          },
          {
            foreignKeyName: "goal_milestones_goal_id_household_id_fkey"
            columns: ["goal_id", "household_id"]
            isOneToOne: false
            referencedRelation: "goals"
            referencedColumns: ["id", "household_id"]
          },
          {
            foreignKeyName: "goal_milestones_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      goals: {
        Row: {
          created_at: string
          emoji: string | null
          ended_at: string | null
          household_id: string
          id: string
          kid_id: string
          name: string
          started_at: string
          status: Database["public"]["Enums"]["goal_status"]
          target_points: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emoji?: string | null
          ended_at?: string | null
          household_id: string
          id?: string
          kid_id: string
          name: string
          started_at?: string
          status?: Database["public"]["Enums"]["goal_status"]
          target_points: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          emoji?: string | null
          ended_at?: string | null
          household_id?: string
          id?: string
          kid_id?: string
          name?: string
          started_at?: string
          status?: Database["public"]["Enums"]["goal_status"]
          target_points?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "goals_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "goals_kid_id_household_id_fkey"
            columns: ["kid_id", "household_id"]
            isOneToOne: false
            referencedRelation: "kid_balances"
            referencedColumns: ["kid_id", "household_id"]
          },
          {
            foreignKeyName: "goals_kid_id_household_id_fkey"
            columns: ["kid_id", "household_id"]
            isOneToOne: false
            referencedRelation: "kids"
            referencedColumns: ["id", "household_id"]
          },
        ]
      }
      household_invites: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          code_hash: string
          created_at: string
          created_by: string | null
          expires_at: string
          household_id: string
          id: string
          revoked_at: string | null
          role: Database["public"]["Enums"]["member_role"]
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          code_hash: string
          created_at?: string
          created_by?: string | null
          expires_at: string
          household_id: string
          id?: string
          revoked_at?: string | null
          role?: Database["public"]["Enums"]["member_role"]
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          code_hash?: string
          created_at?: string
          created_by?: string | null
          expires_at?: string
          household_id?: string
          id?: string
          revoked_at?: string | null
          role?: Database["public"]["Enums"]["member_role"]
        }
        Relationships: [
          {
            foreignKeyName: "household_invites_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      household_members: {
        Row: {
          created_at: string
          household_id: string
          role: Database["public"]["Enums"]["member_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          household_id: string
          role?: Database["public"]["Enums"]["member_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          household_id?: string
          role?: Database["public"]["Enums"]["member_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "household_members_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      households: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          name: string
          slug: string
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          slug?: string
          timezone?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          slug?: string
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      kid_devices: {
        Row: {
          created_at: string
          household_id: string
          id: string
          last_seen_at: string | null
          name: string | null
          paired_by: string | null
          platform: string
          revoked_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          household_id: string
          id?: string
          last_seen_at?: string | null
          name?: string | null
          paired_by?: string | null
          platform: string
          revoked_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          household_id?: string
          id?: string
          last_seen_at?: string | null
          name?: string | null
          paired_by?: string | null
          platform?: string
          revoked_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "kid_devices_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      kids: {
        Row: {
          archived_at: string | null
          avatar: string
          created_at: string
          household_id: string
          hue: number | null
          id: string
          initials: string | null
          celebrated_through: string
          last_reminded_on: string | null
          name: string
          reminder_time: string | null
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          avatar?: string
          created_at?: string
          household_id: string
          hue?: number | null
          id?: string
          initials?: string | null
          celebrated_through?: string
          last_reminded_on?: string | null
          name: string
          reminder_time?: string | null
          sort_order?: number
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          avatar?: string
          created_at?: string
          household_id?: string
          hue?: number | null
          id?: string
          initials?: string | null
          celebrated_through?: string
          last_reminded_on?: string | null
          name?: string
          reminder_time?: string | null
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "kids_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      point_entries: {
        Row: {
          amount: number
          completion_id: string | null
          created_at: string
          created_by: string | null
          household_id: string
          id: string
          kid_id: string
          kind: Database["public"]["Enums"]["point_kind"]
          label: string
          note: string | null
          reverses_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          completion_id?: string | null
          created_at?: string
          created_by?: string | null
          household_id: string
          id?: string
          kid_id: string
          kind: Database["public"]["Enums"]["point_kind"]
          label: string
          note?: string | null
          reverses_id?: string | null
        }
        Update: {
          amount?: number
          completion_id?: string | null
          created_at?: string
          created_by?: string | null
          household_id?: string
          id?: string
          kid_id?: string
          kind?: Database["public"]["Enums"]["point_kind"]
          label?: string
          note?: string | null
          reverses_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "point_entries_completion_id_household_id_fkey"
            columns: ["completion_id", "household_id"]
            isOneToOne: false
            referencedRelation: "completions"
            referencedColumns: ["id", "household_id"]
          },
          {
            foreignKeyName: "point_entries_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "point_entries_kid_id_household_id_fkey"
            columns: ["kid_id", "household_id"]
            isOneToOne: false
            referencedRelation: "kid_balances"
            referencedColumns: ["kid_id", "household_id"]
          },
          {
            foreignKeyName: "point_entries_kid_id_household_id_fkey"
            columns: ["kid_id", "household_id"]
            isOneToOne: false
            referencedRelation: "kids"
            referencedColumns: ["id", "household_id"]
          },
          {
            foreignKeyName: "point_entries_reverses_id_fkey"
            columns: ["reverses_id"]
            isOneToOne: true
            referencedRelation: "point_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          id: string
          terms_accepted_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          id: string
          terms_accepted_at?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          id?: string
          terms_accepted_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          created_at: string
          endpoint: string
          household_id: string
          id: string
          keys: Json | null
          kid_id: string | null
          last_used_at: string | null
          platform: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          endpoint: string
          household_id: string
          id?: string
          keys?: Json | null
          kid_id?: string | null
          last_used_at?: string | null
          platform: string
          user_id: string
        }
        Update: {
          created_at?: string
          endpoint?: string
          household_id?: string
          id?: string
          keys?: Json | null
          kid_id?: string | null
          last_used_at?: string | null
          platform?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "push_subscriptions_kid_id_household_id_fkey"
            columns: ["kid_id", "household_id"]
            isOneToOne: false
            referencedRelation: "kid_balances"
            referencedColumns: ["kid_id", "household_id"]
          },
          {
            foreignKeyName: "push_subscriptions_kid_id_household_id_fkey"
            columns: ["kid_id", "household_id"]
            isOneToOne: false
            referencedRelation: "kids"
            referencedColumns: ["id", "household_id"]
          },
        ]
      }
      streak_excused_days: {
        Row: {
          created_at: string
          created_by: string | null
          day: string
          household_id: string
          kid_id: string
          streak_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          day: string
          household_id: string
          kid_id: string
          streak_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          day?: string
          household_id?: string
          kid_id?: string
          streak_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "streak_excused_days_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "streak_excused_days_kid_id_household_id_fkey"
            columns: ["kid_id", "household_id"]
            isOneToOne: false
            referencedRelation: "kid_balances"
            referencedColumns: ["kid_id", "household_id"]
          },
          {
            foreignKeyName: "streak_excused_days_kid_id_household_id_fkey"
            columns: ["kid_id", "household_id"]
            isOneToOne: false
            referencedRelation: "kids"
            referencedColumns: ["id", "household_id"]
          },
          {
            foreignKeyName: "streak_excused_days_streak_id_household_id_fkey"
            columns: ["streak_id", "household_id"]
            isOneToOne: false
            referencedRelation: "streaks"
            referencedColumns: ["id", "household_id"]
          },
        ]
      }
      streak_rewards: {
        Row: {
          created_at: string
          household_id: string
          id: string
          kid_id: string
          point_entry_id: string | null
          reached_on: string
          streak_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          household_id: string
          id?: string
          kid_id: string
          point_entry_id?: string | null
          reached_on: string
          streak_id: string
        }
        Update: {
          created_at?: string
          household_id?: string
          id?: string
          kid_id?: string
          point_entry_id?: string | null
          reached_on?: string
          streak_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "streak_rewards_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "streak_rewards_kid_id_household_id_fkey"
            columns: ["kid_id", "household_id"]
            isOneToOne: false
            referencedRelation: "kid_balances"
            referencedColumns: ["kid_id", "household_id"]
          },
          {
            foreignKeyName: "streak_rewards_kid_id_household_id_fkey"
            columns: ["kid_id", "household_id"]
            isOneToOne: false
            referencedRelation: "kids"
            referencedColumns: ["id", "household_id"]
          },
          {
            foreignKeyName: "streak_rewards_point_entry_id_fkey"
            columns: ["point_entry_id"]
            isOneToOne: false
            referencedRelation: "point_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "streak_rewards_streak_id_household_id_fkey"
            columns: ["streak_id", "household_id"]
            isOneToOne: false
            referencedRelation: "streaks"
            referencedColumns: ["id", "household_id"]
          },
        ]
      }
      streak_tasks: {
        Row: {
          household_id: string
          streak_id: string
          task_id: string
        }
        ComputedFields: never
        Insert: {
          household_id: string
          streak_id: string
          task_id: string
        }
        Update: {
          household_id?: string
          streak_id?: string
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "streak_tasks_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "streak_tasks_streak_id_household_id_fkey"
            columns: ["streak_id", "household_id"]
            isOneToOne: false
            referencedRelation: "streaks"
            referencedColumns: ["id", "household_id"]
          },
          {
            foreignKeyName: "streak_tasks_task_id_household_id_fkey"
            columns: ["task_id", "household_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id", "household_id"]
          },
        ]
      }
      streaks: {
        Row: {
          active: boolean
          bonus_points: number
          created_at: string
          days_required: number
          four_in_a_row_points: number
          household_id: string
          id: string
          name: string
          skip_weekends: boolean
          tasks_needed: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          bonus_points?: number
          created_at?: string
          days_required: number
          four_in_a_row_points?: number
          household_id: string
          id?: string
          name: string
          skip_weekends?: boolean
          tasks_needed?: number | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          bonus_points?: number
          created_at?: string
          days_required?: number
          four_in_a_row_points?: number
          household_id?: string
          id?: string
          name?: string
          skip_weekends?: boolean
          tasks_needed?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "streaks_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      task_assignments: {
        Row: {
          household_id: string
          kid_id: string
          task_id: string
        }
        ComputedFields: never
        Insert: {
          household_id: string
          kid_id: string
          task_id: string
        }
        Update: {
          household_id?: string
          kid_id?: string
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_assignments_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_assignments_kid_id_household_id_fkey"
            columns: ["kid_id", "household_id"]
            isOneToOne: false
            referencedRelation: "kid_balances"
            referencedColumns: ["kid_id", "household_id"]
          },
          {
            foreignKeyName: "task_assignments_kid_id_household_id_fkey"
            columns: ["kid_id", "household_id"]
            isOneToOne: false
            referencedRelation: "kids"
            referencedColumns: ["id", "household_id"]
          },
          {
            foreignKeyName: "task_assignments_task_id_household_id_fkey"
            columns: ["task_id", "household_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id", "household_id"]
          },
        ]
      }
      tasks: {
        Row: {
          active: boolean
          created_at: string
          description: string | null
          frequency: Database["public"]["Enums"]["task_frequency"]
          household_id: string
          id: string
          name: string
          points: number
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          description?: string | null
          frequency?: Database["public"]["Enums"]["task_frequency"]
          household_id: string
          id?: string
          name: string
          points: number
          sort_order?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          description?: string | null
          frequency?: Database["public"]["Enums"]["task_frequency"]
          household_id?: string
          id?: string
          name?: string
          points?: number
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      goal_progress: {
        Row: {
          goal_id: string | null
          household_id: string | null
          kid_id: string | null
          points: number | null
          target_points: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "goals_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "goals_kid_id_household_id_fkey"
            columns: ["kid_id", "household_id"]
            isOneToOne: false
            referencedRelation: "kid_balances"
            referencedColumns: ["kid_id", "household_id"]
          },
          {
            foreignKeyName: "goals_kid_id_household_id_fkey"
            columns: ["kid_id", "household_id"]
            isOneToOne: false
            referencedRelation: "kids"
            referencedColumns: ["id", "household_id"]
          },
        ]
      }
      kid_balances: {
        Row: {
          balance: number | null
          household_id: string | null
          kid_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "kids_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      accept_invite: { Args: { code: string }; Returns: string }
      approve_all: {
        Args: { kid_id: string; proposal_points?: Json }
        Returns: number
      }
      approve_completion: {
        Args: { completion_id: string; points?: number }
        Returns: {
          amount: number
          completion_id: string | null
          created_at: string
          created_by: string | null
          household_id: string
          id: string
          kid_id: string
          kind: Database["public"]["Enums"]["point_kind"]
          label: string
          note: string | null
          reverses_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "point_entries"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      award_bonus: {
        Args: { kid_id: string; label: string; note?: string; points: number }
        Returns: {
          amount: number
          completion_id: string | null
          created_at: string
          created_by: string | null
          household_id: string
          id: string
          kid_id: string
          kind: Database["public"]["Enums"]["point_kind"]
          label: string
          note: string | null
          reverses_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "point_entries"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_household: {
        Args: { accept_terms?: boolean; name: string; timezone?: string }
        Returns: {
          created_at: string
          created_by: string | null
          id: string
          name: string
          slug: string
          timezone: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "households"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      mark_celebrated: {
        Args: { kid_id: string; through: string }
        Returns: undefined
      }
      register_push: {
        Args: { endpoint: string; household_id: string; keys?: Json; kid_id?: string; platform: string }
        Returns: {
          created_at: string
          endpoint: string
          household_id: string
          id: string
          keys: Json | null
          kid_id: string | null
          last_used_at: string | null
          platform: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "push_subscriptions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_invite: {
        Args: { household_id: string }
        Returns: {
          code: string
          expires_at: string
          id: string
        }[]
      }
      create_pairing_code: {
        Args: { household_id: string }
        Returns: {
          code: string
          expires_at: string
        }[]
      }
      deny_completion: {
        Args: { completion_id: string }
        Returns: {
          completed_on: string
          created_at: string
          decided_at: string | null
          decided_by: string | null
          household_id: string
          id: string
          kid_id: string
          kind: Database["public"]["Enums"]["completion_kind"]
          name: string
          note: string | null
          period_key: string | null
          points: number | null
          status: Database["public"]["Enums"]["completion_status"]
          submitted_by: string | null
          task_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "completions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      grant_streak_reward: {
        Args: {
          in_a_row?: number
          kid_id: string
          reached_on: string
          streak_id: string
        }
        Returns: {
          created_at: string
          household_id: string
          id: string
          kid_id: string
          point_entry_id: string | null
          reached_on: string
          streak_id: string
        }
        SetofOptions: {
          from: "*"
          to: "streak_rewards"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      kids_with_pin: { Args: { household_id: string }; Returns: string[] }
      pair_device: {
        Args: { code: string; name?: string; platform: string }
        Returns: {
          created_at: string
          household_id: string
          id: string
          last_seen_at: string | null
          name: string | null
          paired_by: string | null
          platform: string
          revoked_at: string | null
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "kid_devices"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      recall_completion: {
        Args: { completion_id: string }
        Returns: {
          completed_on: string
          created_at: string
          decided_at: string | null
          decided_by: string | null
          household_id: string
          id: string
          kid_id: string
          kind: Database["public"]["Enums"]["completion_kind"]
          name: string
          note: string | null
          period_key: string | null
          points: number | null
          status: Database["public"]["Enums"]["completion_status"]
          submitted_by: string | null
          task_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "completions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      redeem_goal: {
        Args: { goal_id: string }
        Returns: {
          created_at: string
          emoji: string | null
          ended_at: string | null
          household_id: string
          id: string
          kid_id: string
          name: string
          started_at: string
          status: Database["public"]["Enums"]["goal_status"]
          target_points: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "goals"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_kid_pin: { Args: { kid_id: string; pin: string }; Returns: undefined }
      undo_entry: {
        Args: { entry_id: string }
        Returns: {
          amount: number
          completion_id: string | null
          created_at: string
          created_by: string | null
          household_id: string
          id: string
          kid_id: string
          kind: Database["public"]["Enums"]["point_kind"]
          label: string
          note: string | null
          reverses_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "point_entries"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      use_ticket: {
        Args: { game: string; kid_id: string }
        Returns: {
          earned_at: string
          game: string | null
          household_id: string
          id: string
          kid_id: string
          streak_reward_id: string | null
          used_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "arcade_tickets"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      verify_kid_pin: {
        Args: { kid_id: string; pin: string }
        Returns: boolean
      }
    }
    Enums: {
      completion_kind: "task" | "proposal"
      completion_status: "pending" | "approved" | "denied" | "undone"
      goal_status: "active" | "redeemed" | "cancelled"
      member_role: "owner" | "parent"
      point_kind:
        | "task"
        | "proposal"
        | "bonus"
        | "streak_reward"
        | "adjustment"
        | "reversal"
      task_frequency: "daily" | "weekly" | "biweekly" | "monthly" | "yearly"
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
      completion_kind: ["task", "proposal"],
      completion_status: ["pending", "approved", "denied", "undone"],
      goal_status: ["active", "redeemed", "cancelled"],
      member_role: ["owner", "parent"],
      point_kind: [
        "task",
        "proposal",
        "bonus",
        "streak_reward",
        "adjustment",
        "reversal",
      ],
      task_frequency: ["daily", "weekly", "biweekly", "monthly", "yearly"],
    },
  },
} as const
