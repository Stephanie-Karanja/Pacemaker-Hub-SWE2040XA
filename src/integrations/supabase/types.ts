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
      announcement_reads: {
        Row: {
          announcement_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          announcement_id: string
          user_id?: string
        }
        Update: {
          announcement_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcement_reads_announcement_id_fkey"
            columns: ["announcement_id"]
            isOneToOne: false
            referencedRelation: "announcements"
            referencedColumns: ["id"]
          },
        ]
      }
      announcements: {
        Row: {
          audience: string
          created_at: string
          created_by: string
          id: string
          message: string
          send_at: string
        }
        ComputedFields: never
        Insert: {
          audience: string
          created_at?: string
          created_by?: string
          id?: string
          message: string
          send_at?: string
        }
        Update: {
          audience?: string
          created_at?: string
          created_by?: string
          id?: string
          message?: string
          send_at?: string
        }
        Relationships: []
      }
      attendance: {
        Row: {
          check_in: string
          check_out: string | null
          day: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          check_in?: string
          check_out?: string | null
          day: string
          id?: string
          user_id: string
        }
        Update: {
          check_in?: string
          check_out?: string | null
          day?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      learners: {
        Row: {
          created_at: string
          gender: string
          id: string
          level: string
          name: string
          volunteer_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          gender: string
          id?: string
          level: string
          name: string
          volunteer_id: string
        }
        Update: {
          created_at?: string
          gender?: string
          id?: string
          level?: string
          name?: string
          volunteer_id?: string
        }
        Relationships: []
      }
      lesson_plans: {
        Row: {
          created_at: string
          id: string
          plan: NonNullable<Json>
          plan_key: string
          user_id: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          plan: NonNullable<Json>
          plan_key: string
          user_id: string
          week_start: string
        }
        Update: {
          created_at?: string
          id?: string
          plan?: NonNullable<Json>
          plan_key?: string
          user_id?: string
          week_start?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          classes: string
          cohort: number | null
          contact_email: string
          created_at: string
          email: string
          id: string
          must_change_password: boolean
          name: string
          phone: string
          school_id: string | null
          subjects: string
        }
        ComputedFields: never
        Insert: {
          classes?: string
          cohort?: number | null
          contact_email?: string
          created_at?: string
          email?: string
          id: string
          must_change_password?: boolean
          name?: string
          phone?: string
          school_id?: string | null
          subjects?: string
        }
        Update: {
          classes?: string
          cohort?: number | null
          contact_email?: string
          created_at?: string
          email?: string
          id?: string
          must_change_password?: boolean
          name?: string
          phone?: string
          school_id?: string | null
          subjects?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      schools: {
        Row: {
          boys: number | null
          created_at: string
          girls: number | null
          id: string
          location: string | null
          name: string
          total_students: number | null
        }
        ComputedFields: never
        Insert: {
          boys?: number | null
          created_at?: string
          girls?: number | null
          id?: string
          location?: string | null
          name: string
          total_students?: number | null
        }
        Update: {
          boys?: number | null
          created_at?: string
          girls?: number | null
          id?: string
          location?: string | null
          name?: string
          total_students?: number | null
        }
        Relationships: []
      }
      tarl_sessions: {
        Row: {
          attendance: NonNullable<Json>
          id: string
          notes: NonNullable<Json>
          number: number
          progress: NonNullable<Json>
          session_date: string
          volunteer_id: string
        }
        ComputedFields: never
        Insert: {
          attendance?: NonNullable<Json>
          id?: string
          notes?: NonNullable<Json>
          number: number
          progress?: NonNullable<Json>
          session_date?: string
          volunteer_id: string
        }
        Update: {
          attendance?: NonNullable<Json>
          id?: string
          notes?: NonNullable<Json>
          number?: number
          progress?: NonNullable<Json>
          session_date?: string
          volunteer_id?: string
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_staff: { Args: { _user_id: string }; Returns: boolean }
      my_cohort: { Args: Record<PropertyKey, never>; Returns: number }
    }
    Enums: {
      app_role: "volunteer" | "coordinator" | "super_coordinator"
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
      app_role: ["volunteer", "coordinator", "super_coordinator"],
    },
  },
} as const
