export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      about_section_items: {
        Row: {
          created_at: string
          highlights: string[]
          id: string
          is_published: boolean
          link_label: string | null
          link_url: string | null
          period: string | null
          section_id: string
          sort_order: number
          subtitle: string | null
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          highlights?: string[]
          id?: string
          is_published?: boolean
          link_label?: string | null
          link_url?: string | null
          period?: string | null
          section_id: string
          sort_order?: number
          subtitle?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          highlights?: string[]
          id?: string
          is_published?: boolean
          link_label?: string | null
          link_url?: string | null
          period?: string | null
          section_id?: string
          sort_order?: number
          subtitle?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "about_section_items_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "about_sections"
            referencedColumns: ["id"]
          }
        ]
      }
      about_sections: {
        Row: {
          body_markdown: string | null
          created_at: string
          description: string | null
          eyebrow_label: string
          id: string
          is_published: boolean
          layout_type: string
          slug: string
          sort_order: number
          title: string
          updated_at: string
        }
        Insert: {
          body_markdown?: string | null
          created_at?: string
          description?: string | null
          eyebrow_label: string
          id?: string
          is_published?: boolean
          layout_type: string
          slug: string
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          body_markdown?: string | null
          created_at?: string
          description?: string | null
          eyebrow_label?: string
          id?: string
          is_published?: boolean
          layout_type?: string
          slug?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      certificate_categories: {
        Row: {
          created_at: string
          label: string
          slug: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          label: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          label?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      certificates: {
        Row: {
          category: string
          created_at: string
          credential_url: string | null
          date_label: string
          id: string
          is_published: boolean
          issuer: string
          preview_image: string | null
          sort_order: number
          status: string
          summary: string
          title: string
          updated_at: string
        }
        Insert: {
          category: string
          created_at?: string
          credential_url?: string | null
          date_label: string
          id: string
          is_published?: boolean
          issuer: string
          preview_image?: string | null
          sort_order?: number
          status: string
          summary: string
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          credential_url?: string | null
          date_label?: string
          id?: string
          is_published?: boolean
          issuer?: string
          preview_image?: string | null
          sort_order?: number
          status?: string
          summary?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "certificates_category_fkey"
            columns: ["category"]
            isOneToOne: false
            referencedRelation: "certificate_categories"
            referencedColumns: ["slug"]
          }
        ]
      }
      project_categories: {
        Row: {
          created_at: string
          label: string
          slug: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          label: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          label?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      project_skills: {
        Row: {
          project_id: string
          skill_key: string
          sort_order: number
        }
        Insert: {
          project_id: string
          skill_key: string
          sort_order?: number
        }
        Update: {
          project_id?: string
          skill_key?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "project_skills_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_skills_skill_key_fkey"
            columns: ["skill_key"]
            isOneToOne: false
            referencedRelation: "skills"
            referencedColumns: ["key"]
          }
        ]
      }
      projects: {
        Row: {
          category: string
          created_at: string
          description: string
          devpost_url: string | null
          featured: boolean
          featured_order: number | null
          github_url: string | null
          id: string
          is_published: boolean
          live_url: string | null
          preview_gif: string | null
          preview_image: string | null
          preview_images: string[]
          preview_video: string | null
          sort_order: number
          status: string
          title: string
          updated_at: string
          writeup_url: string | null
        }
        Insert: {
          category: string
          created_at?: string
          description: string
          devpost_url?: string | null
          featured?: boolean
          featured_order?: number | null
          github_url?: string | null
          id: string
          is_published?: boolean
          live_url?: string | null
          preview_gif?: string | null
          preview_image?: string | null
          preview_images?: string[]
          preview_video?: string | null
          sort_order?: number
          status: string
          title: string
          updated_at?: string
          writeup_url?: string | null
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          devpost_url?: string | null
          featured?: boolean
          featured_order?: number | null
          github_url?: string | null
          id?: string
          is_published?: boolean
          live_url?: string | null
          preview_gif?: string | null
          preview_image?: string | null
          preview_images?: string[]
          preview_video?: string | null
          sort_order?: number
          status?: string
          title?: string
          updated_at?: string
          writeup_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "projects_category_fkey"
            columns: ["category"]
            isOneToOne: false
            referencedRelation: "project_categories"
            referencedColumns: ["slug"]
          }
        ]
      }
      site_profile: {
        Row: {
          contact_availability_text: string
          contact_focus_text: string
          cv_url: string
          detailed_about_paragraphs: string[]
          detailed_about_title: string
          hero_bio: string
          hero_headline: string
          hero_roles: string[]
          hero_status_messages: string[]
          hero_subtitle: string
          home_about_paragraphs: string[]
          home_about_title: string
          id: string
          owner_name: string
          portrait_url: string
          security_values: string[]
          static_stats: Json
          updated_at: string
        }
        Insert: {
          contact_availability_text: string
          contact_focus_text: string
          cv_url: string
          detailed_about_paragraphs?: string[]
          detailed_about_title: string
          hero_bio: string
          hero_headline: string
          hero_roles?: string[]
          hero_status_messages?: string[]
          hero_subtitle: string
          home_about_paragraphs?: string[]
          home_about_title: string
          id?: string
          owner_name: string
          portrait_url: string
          security_values?: string[]
          static_stats?: Json
          updated_at?: string
        }
        Update: {
          contact_availability_text?: string
          contact_focus_text?: string
          cv_url?: string
          detailed_about_paragraphs?: string[]
          detailed_about_title?: string
          hero_bio?: string
          hero_headline?: string
          hero_roles?: string[]
          hero_status_messages?: string[]
          hero_subtitle?: string
          home_about_paragraphs?: string[]
          home_about_title?: string
          id?: string
          owner_name?: string
          portrait_url?: string
          security_values?: string[]
          static_stats?: Json
          updated_at?: string
        }
        Relationships: []
      }
      skills: {
        Row: {
          category: string
          color: string
          created_at: string
          icon_kind: string
          icon_ref: string
          is_published: boolean
          key: string
          label: string
          show_in_marquee: boolean
          sort_order: number
          updated_at: string
        }
        Insert: {
          category?: string
          color?: string
          created_at?: string
          icon_kind: string
          icon_ref: string
          is_published?: boolean
          key: string
          label: string
          show_in_marquee?: boolean
          sort_order?: number
          updated_at?: string
        }
        Update: {
          category?: string
          color?: string
          created_at?: string
          icon_kind?: string
          icon_ref?: string
          is_published?: boolean
          key?: string
          label?: string
          show_in_marquee?: boolean
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      social_links: {
        Row: {
          created_at: string
          description: string
          href: string
          icon_kind: string
          icon_ref: string
          id: string
          is_published: boolean
          label: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string
          href: string
          icon_kind: string
          icon_ref: string
          id?: string
          is_published?: boolean
          label: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          href?: string
          icon_kind?: string
          icon_ref?: string
          id?: string
          is_published?: boolean
          label?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      is_owner: { Args: never; Returns: boolean }
      owner_id: { Args: never; Returns: string }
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
  public: {
    Enums: {},
  },
} as const
