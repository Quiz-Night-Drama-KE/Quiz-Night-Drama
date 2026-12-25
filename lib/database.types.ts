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
    PostgrestVersion: "14.18"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      checkin_votes: {
        Row: { game_id: string; org_id: string; round_number: number; team_id: string; choice: number }
        Insert: { game_id: string; org_id: string; round_number: number; team_id: string; choice: number }
        Update: { game_id?: string; org_id?: string; round_number?: number; team_id?: string; choice?: number }
        Relationships: []
      }
      invitations: {
        Row: { created_at: string; email: string; expires_at: string; id: string; invited_by: string | null; org_id: string; role: string }
        Insert: { created_at?: string; email: string; expires_at?: string; id?: string; invited_by?: string | null; org_id: string; role: string }
        Update: { created_at?: string; email?: string; expires_at?: string; id?: string; invited_by?: string | null; org_id?: string; role?: string }
        Relationships: []
      }
      ai_usage: {
        Row: {
          created_at: string
          feature: string
          finished_at: string | null
          id: string
          input_tokens: number | null
          model: string | null
          org_id: string
          output_tokens: number | null
          succeeded: boolean | null
          user_id: string | null
          weight: number
        }
        Insert: {
          created_at?: string
          feature: string
          finished_at?: string | null
          id?: string
          input_tokens?: number | null
          model?: string | null
          org_id: string
          output_tokens?: number | null
          succeeded?: boolean | null
          user_id: string
          weight?: number
        }
        Update: {
          created_at?: string
          feature?: string
          finished_at?: string | null
          id?: string
          input_tokens?: number | null
          model?: string | null
          org_id?: string
          output_tokens?: number | null
          succeeded?: boolean | null
          user_id?: string | null
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "ai_usage_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      answers: {
        Row: {
          answer_ms: number | null
          auto_correct: boolean | null
          auto_points: number | null
          game_id: string
          is_close_match: boolean
          org_id: string
          override: boolean | null
          override_points: number | null
          payload: Json
          question_id: string
          submitted_at: string
          team_id: string
        }
        Insert: {
          answer_ms?: number | null
          auto_correct?: boolean | null
          auto_points?: number | null
          game_id: string
          is_close_match?: boolean
          org_id: string
          override?: boolean | null
          override_points?: number | null
          payload: Json
          question_id: string
          submitted_at?: string
          team_id: string
        }
        Update: {
          answer_ms?: number | null
          auto_correct?: boolean | null
          auto_points?: number | null
          game_id?: string
          is_close_match?: boolean
          org_id?: string
          override?: boolean | null
          override_points?: number | null
          payload?: Json
          question_id?: string
          submitted_at?: string
          team_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "answers_game_id_question_id_fkey"
            columns: ["game_id", "question_id"]
            isOneToOne: false
            referencedRelation: "game_questions"
            referencedColumns: ["game_id", "question_id"]
          },
          {
            foreignKeyName: "answers_team_id_org_id_fkey"
            columns: ["team_id", "org_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id", "org_id"]
          },
        ]
      }
      disputes: {
        Row: {
          created_at: string
          decided_at: string | null
          game_id: string
          id: string
          note: string
          org_id: string
          question_id: string
          reply: string
          status: string
          team_id: string
        }
        Insert: {
          created_at?: string
          decided_at?: string | null
          game_id: string
          id?: string
          note?: string
          org_id: string
          question_id: string
          reply?: string
          status?: string
          team_id: string
        }
        Update: {
          created_at?: string
          decided_at?: string | null
          game_id?: string
          id?: string
          note?: string
          org_id?: string
          question_id?: string
          reply?: string
          status?: string
          team_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "disputes_game_id_question_id_fkey"
            columns: ["game_id", "question_id"]
            isOneToOne: false
            referencedRelation: "game_questions"
            referencedColumns: ["game_id", "question_id"]
          },
          {
            foreignKeyName: "disputes_team_id_org_id_fkey"
            columns: ["team_id", "org_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id", "org_id"]
          },
        ]
      }
      game_questions: {
        Row: {
          points_multiplier: number
          game_id: string
          org_id: string
          position: number
          question_id: string
          round_number: number
          round_topic: string
        }
        Insert: {
          points_multiplier?: number
          game_id: string
          org_id: string
          position: number
          question_id: string
          round_number: number
          round_topic: string
        }
        Update: {
          points_multiplier?: number
          game_id?: string
          org_id?: string
          position?: number
          question_id?: string
          round_number?: number
          round_topic?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_questions_game_id_org_id_fkey"
            columns: ["game_id", "org_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id", "org_id"]
          },
          {
            foreignKeyName: "game_questions_question_id_org_id_fkey"
            columns: ["question_id", "org_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id", "org_id"]
          },
        ]
      }
      games: {
        Row: {
          extra_seconds: number
          question_results: Json
          final_bonus: boolean
          checkins: Json | null
          leaderboard_shown: boolean
          question_seconds: number
          revealed_at: string | null
          closed_at: string | null
          created_at: string
          created_by: string | null
          current_round: number
          id: string
          marked_rounds: number
          max_teams: number | null
          night_id: string
          org_id: string
          phase: string
          pin: string
          players_per_team: number | null
          reveal_step: number | null
          results_recorded_at: string | null
          shown: number
          updated_at: string
        }
        Insert: {
          extra_seconds?: number
          question_results?: Json
          final_bonus?: boolean
          checkins?: Json | null
          leaderboard_shown?: boolean
          question_seconds?: number
          revealed_at?: string | null
          closed_at?: string | null
          created_at?: string
          created_by?: string | null
          current_round?: number
          id?: string
          marked_rounds?: number
          max_teams?: number | null
          night_id: string
          org_id: string
          phase?: string
          pin: string
          players_per_team?: number | null
          reveal_step?: number | null
          results_recorded_at?: string | null
          shown?: number
          updated_at?: string
        }
        Update: {
          extra_seconds?: number
          question_results?: Json
          final_bonus?: boolean
          checkins?: Json | null
          leaderboard_shown?: boolean
          question_seconds?: number
          revealed_at?: string | null
          closed_at?: string | null
          created_at?: string
          created_by?: string | null
          current_round?: number
          id?: string
          marked_rounds?: number
          max_teams?: number | null
          night_id?: string
          org_id?: string
          phase?: string
          pin?: string
          players_per_team?: number | null
          reveal_step?: number | null
          results_recorded_at?: string | null
          shown?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "games_night_id_org_id_fkey"
            columns: ["night_id", "org_id"]
            isOneToOne: false
            referencedRelation: "nights"
            referencedColumns: ["id", "org_id"]
          },
          {
            foreignKeyName: "games_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      nights: {
        Row: {
          final_bonus: boolean
          checkin_tone: string
          question_seconds: number
          created_at: string
          id: string
          imported: boolean
          night_date: string
          org_id: string
          owner_id: string | null
          status: string
          title: string
          updated_at: string
          venue: string | null
          venue_key: string | null
        }
        Insert: {
          final_bonus?: boolean
          checkin_tone?: string
          question_seconds?: number
          created_at?: string
          id?: string
          imported?: boolean
          night_date: string
          org_id: string
          owner_id?: string | null
          status?: string
          title: string
          updated_at?: string
          venue?: string | null
          venue_key?: string | null
        }
        Update: {
          final_bonus?: boolean
          checkin_tone?: string
          question_seconds?: number
          created_at?: string
          id?: string
          imported?: boolean
          night_date?: string
          org_id?: string
          owner_id?: string | null
          status?: string
          title?: string
          updated_at?: string
          venue?: string | null
          venue_key?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "nights_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_members: {
        Row: {
          created_at: string
          org_id: string
          role: string
          user_id: string
        }
        Insert: {
          created_at?: string
          org_id: string
          role?: string
          user_id: string
        }
        Update: {
          created_at?: string
          org_id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_members_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          ai_daily_request_limit: number
          created_at: string
          id: string
          name: string
          setup_checklist_dismissed_at: string | null
        }
        Insert: {
          ai_daily_request_limit?: number
          created_at?: string
          id?: string
          name: string
          setup_checklist_dismissed_at?: string | null
        }
        Update: {
          ai_daily_request_limit?: number
          created_at?: string
          id?: string
          name?: string
          setup_checklist_dismissed_at?: string | null
        }
        Relationships: []
      }
      question_uses: {
        Row: {
          night_id: string
          org_id: string
          question_id: string
          used_on: string
          venue_key: string
        }
        Insert: {
          night_id: string
          org_id: string
          question_id: string
          used_on: string
          venue_key: string
        }
        Update: {
          night_id?: string
          org_id?: string
          question_id?: string
          used_on?: string
          venue_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "question_uses_night_id_fkey"
            columns: ["night_id"]
            isOneToOne: false
            referencedRelation: "nights"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "question_uses_night_org_fkey"
            columns: ["night_id", "org_id"]
            isOneToOne: false
            referencedRelation: "nights"
            referencedColumns: ["id", "org_id"]
          },
          {
            foreignKeyName: "question_uses_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "question_uses_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "question_uses_question_org_fkey"
            columns: ["question_id", "org_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id", "org_id"]
          },
        ]
      }
      questions: {
        Row: {
          archived_at: string | null
          ai_check: Json | null
          answer: Json
          body: string | null
          created_at: string
          id: string
          night_id: string | null
          options: Json | null
          org_id: string
          owner_id: string | null
          position: number
          round_id: string | null
          source: string
          status: string
          text: string
          times_correct: number
          times_played: number
          type: string
          updated_at: string
          topic: string | null
          copied_from: string | null
          freshness_checked_at: string | null
          is_time_sensitive: boolean | null
          freshness_reason: string | null
          timeless_rewrite: Json | null
          type_changed_at: string | null
        }
        Insert: {
          archived_at?: string | null
          ai_check?: Json | null
          answer?: Json
          body?: string | null
          created_at?: string
          id?: string
          night_id?: string | null
          options?: Json | null
          org_id: string
          owner_id?: string | null
          position?: number
          round_id?: string | null
          source: string
          status?: string
          text: string
          times_correct?: number
          times_played?: number
          type: string
          updated_at?: string
          topic?: string | null
          copied_from?: string | null
          freshness_checked_at?: string | null
          is_time_sensitive?: boolean | null
          freshness_reason?: string | null
          timeless_rewrite?: Json | null
          type_changed_at?: string | null
        }
        Update: {
          archived_at?: string | null
          ai_check?: Json | null
          answer?: Json
          body?: string | null
          created_at?: string
          id?: string
          night_id?: string | null
          options?: Json | null
          org_id?: string
          owner_id?: string | null
          position?: number
          round_id?: string | null
          source?: string
          status?: string
          text?: string
          times_correct?: number
          times_played?: number
          type?: string
          updated_at?: string
          topic?: string | null
          copied_from?: string | null
          freshness_checked_at?: string | null
          is_time_sensitive?: boolean | null
          freshness_reason?: string | null
          timeless_rewrite?: Json | null
          type_changed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "questions_night_id_fkey"
            columns: ["night_id"]
            isOneToOne: false
            referencedRelation: "nights"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "questions_night_org_fkey"
            columns: ["night_id", "org_id"]
            isOneToOne: false
            referencedRelation: "nights"
            referencedColumns: ["id", "org_id"]
          },
          {
            foreignKeyName: "questions_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "questions_round_id_night_id_fkey"
            columns: ["round_id", "night_id"]
            isOneToOne: false
            referencedRelation: "rounds"
            referencedColumns: ["id", "night_id"]
          },
        ]
      }
      rejections: {
        Row: {
          answer: string
          created_at: string
          id: string
          note: string
          org_id: string
          owner_id: string | null
          question_text: string
          reasons: string[]
          topic: string
        }
        Insert: {
          answer?: string
          created_at?: string
          id?: string
          note?: string
          org_id: string
          owner_id?: string | null
          question_text: string
          reasons?: string[]
          topic?: string
        }
        Update: {
          answer?: string
          created_at?: string
          id?: string
          note?: string
          org_id?: string
          owner_id?: string | null
          question_text?: string
          reasons?: string[]
          topic?: string
        }
        Relationships: [
          {
            foreignKeyName: "rejections_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      rounds: {
        Row: {
          ai_notes: string
          checkin: Json | null
          created_at: string
          id: string
          night_id: string
          org_id: string
          planned_count: number
          position: number
          topic: string
        }
        Insert: {
          ai_notes?: string
          checkin?: Json | null
          created_at?: string
          id?: string
          night_id: string
          org_id: string
          planned_count: number
          position: number
          topic: string
        }
        Update: {
          ai_notes?: string
          checkin?: Json | null
          created_at?: string
          id?: string
          night_id?: string
          org_id?: string
          planned_count?: number
          position?: number
          topic?: string
        }
        Relationships: [
          {
            foreignKeyName: "rounds_night_id_fkey"
            columns: ["night_id"]
            isOneToOne: false
            referencedRelation: "nights"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rounds_night_org_fkey"
            columns: ["night_id", "org_id"]
            isOneToOne: false
            referencedRelation: "nights"
            referencedColumns: ["id", "org_id"]
          },
          {
            foreignKeyName: "rounds_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      teams: {
        Row: {
          rejoin_code: string | null
          avatar: number | null
          colour: number | null
          device_hash: string | null
          game_id: string
          id: string
          joined_at: string
          name: string
          name_key: string | null
          org_id: string
          token_hash: string
        }
        Insert: {
          rejoin_code?: string | null
          avatar?: number | null
          colour?: number | null
          device_hash?: string | null
          game_id: string
          id?: string
          joined_at?: string
          name: string
          name_key?: string | null
          org_id: string
          token_hash: string
        }
        Update: {
          rejoin_code?: string | null
          avatar?: number | null
          colour?: number | null
          device_hash?: string | null
          game_id?: string
          id?: string
          joined_at?: string
          name?: string
          name_key?: string | null
          org_id?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "teams_game_id_org_id_fkey"
            columns: ["game_id", "org_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id", "org_id"]
          },
        ]
      }
      venues: {
        Row: {
          archived_at: string | null
          created_at: string
          id: string
          name: string
          org_id: string
          updated_at: string
        }
        Insert: {
          archived_at?: string | null
          created_at?: string
          id?: string
          name: string
          org_id: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          id?: string
          name?: string
          org_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "venues_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      close_game: {
        Args: { target_game_id: string }
        Returns: undefined
      }
      dismiss_setup_checklist: {
        Args: { target_org_id: string }
        Returns: undefined
      }
      finish_ai_request: {
        Args: {
          request_id: string
          request_model: string
          request_succeeded: boolean
          used_input_tokens: number
          used_output_tokens: number
        }
        Returns: undefined
      }
      flag_mark: {
        Args: {
          flag_note: string
          flagged_question_id: string
          team_token: string
        }
        Returns: undefined
      }
      import_quiz: {
        Args: {
          played_on: string
          quiz_org_id: string
          quiz_questions: Json
          quiz_title: string
        }
        Returns: string
      }
      rejoin_team: {
        Args: { game_pin: string; team_code: string; device_key: string; client_ip: string }
        Returns: { team_token: string; joined_game_id: string; error_code: string }[]
      }
      restore_setup_checklist: {
        Args: { target_org_id: string }
        Returns: undefined
      }
      submit_checkin: {
        Args: { team_token: string; picked: number }
        Returns: undefined
      }
      leave_game: {
        Args: { team_token: string }
        Returns: undefined
      }
      join_game: {
        Args: { client_ip: string; device_key: string; game_pin: string; team_name: string }
        Returns: {
          error_code: string
          joined_game_id: string
          team_token: string
        }[]
      }
      host_mark_answers: {
        Args: { marks: Json; target_game_id: string }
        Returns: number
      }
      host_new_team_code: { Args: { target_team_id: string }; Returns: string }
      host_show_leaderboard_early: {
        Args: {
          target_game_id: string
          target_question_id: string
          target_results: Json
          target_shown: number
        }
        Returns: boolean
      }
      host_team_code: { Args: { target_team_id: string }; Returns: string }
      player_checkin: { Args: { team_token: string }; Returns: Json }
      player_game_data: { Args: { team_token: string }; Returns: Json }
      reorder_questions: {
        Args: { ordered_question_ids: string[]; target_round_id: string }
        Returns: undefined
      }
      delete_organization: {
        Args: { confirm_name: string; target_org_id: string }
        Returns: boolean
      }
      create_invitation: {
        Args: { invite_email: string; invite_role: string; target_org_id: string }
        Returns: { has_account: boolean; invitation_id: string }[]
      }
      cancel_invitation: {
        Args: { target_invitation_id: string }
        Returns: undefined
      }
      my_invitations: {
        Args: never
        Returns: { invitation_id: string; invited_by_name: string; org_id: string; organization_name: string; role: string }[]
      }
      respond_to_invitation: {
        Args: { accept: boolean; target_invitation_id: string }
        Returns: string | null
      }
      organization_deletion_impact: {
        Args: { target_org_id: string }
        Returns: { accounts_deleted: number; member_count: number }[]
      }
      list_organization_members: {
        Args: { target_org_id: string }
        Returns: { display_name: string; email: string; joined_at: string; role: string; user_id: string }[]
      }
      remove_organization_member: {
        Args: { target_org_id: string; target_user_id: string }
        Returns: boolean
      }
      reorder_rounds: {
        Args: { ordered_round_ids: string[]; target_night_id: string }
        Returns: undefined
      }
      ai_allowance: {
        Args: { target_org_id: string }
        Returns: { daily_limit: number; used: number }[]
      }
      start_ai_request: {
        Args: { request_feature: string; request_org_id: string; request_user_id: string }
        Returns: string
      }
      submit_answer: {
        Args: {
          answer_payload: Json
          answered_question_id: string
          team_token: string
        }
        Returns: undefined
      }
      update_venue: {
        Args: {
          venue_id: string
          venue_name: string
        }
        Returns: undefined
      }
      past_night_summaries: {
        Args: {
          from_date?: string | null
          page_limit?: number
          page_offset?: number
          search_text?: string | null
          summary_org_id: string
          to_date?: string | null
          venue_name?: string | null
          without_venue?: boolean
        }
        Returns: {
          id: string
          night_date: string
          question_count: number
          status: string
          times_correct: number
          times_played: number
          title: string
          total_count: number
          venue: string | null
        }[]
      }
      venue_night_stats: {
        Args: { stats_org_id: string }
        Returns: {
          is_live: boolean
          last_played_on: string | null
          night_count: number
          planned_count: number
          played_count: number
          venue_key: string
        }[]
      }
      round_topics: {
        Args: { topics_org_id: string }
        Returns: { topic: string }[]
      }
      question_topic_counts: {
        Args: { topics_org_id: string }
        Returns: { name: string; question_count: number }[]
      }
      game_standings: {
        Args: {
          scored_before_question_ids: string[]
          scored_question_ids: string[]
          standings_game_id: string
        }
        Returns: {
          score: number
          score_before: number
          team_id: string
          time_ms: number
          time_ms_before: number
        }[]
      }
    }
    Enums: {
      [_ in never]: never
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const
