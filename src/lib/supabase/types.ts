export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type PlanTierRow = 'basic' | 'standard' | 'pro' | 'school';
export type SchemaTypeRow =
  | 'QUESTION_SET'
  | 'PAIR_SET'
  | 'GROUP_SET'
  | 'ITEM_LIST'
  | 'CLOZE_TEXT'
  | 'SENTENCE_LIST'
  | 'WORD_LIST';
export type VisibilityRow = 'private' | 'unlisted' | 'public';
export type LocaleRow = 'vi' | 'en';
export type FontKeyRow = 'default' | 'primary';
export type TagCategoryRow = 'age' | 'subject' | 'topic';
export type RegistrationModeRow = 'enter_name' | 'anonymous';
export type AssignmentStatusRow = 'active' | 'closed';

export type Database = {
  public: {
    Tables: {
      templates: {
        Row: {
          key: string;
          name_en: string;
          name_vi: string;
          tier_required: 'basic' | 'pro';
          category: string;
          supported_schemas: string[];
          supports_assignment: boolean;
          supports_printable: boolean;
          supports_leaderboard: boolean;
          min_items: number;
          constraints_json: Json;
          sort_order: number;
        };
        Insert: {
          key: string;
          name_en: string;
          name_vi: string;
          tier_required: 'basic' | 'pro';
          category: string;
          supported_schemas: string[];
          supports_assignment?: boolean;
          supports_printable?: boolean;
          supports_leaderboard?: boolean;
          min_items?: number;
          constraints_json?: Json;
          sort_order?: number;
        };
        Update: {
          key?: string;
          name_en?: string;
          name_vi?: string;
          tier_required?: 'basic' | 'pro';
          category?: string;
          supported_schemas?: string[];
          supports_assignment?: boolean;
          supports_printable?: boolean;
          supports_leaderboard?: boolean;
          min_items?: number;
          constraints_json?: Json;
          sort_order?: number;
        };
        Relationships: [];
      };
      visual_styles: {
        Row: {
          key: string;
          name_en: string;
          name_vi: string;
          config_json: Json;
          sort_order: number;
        };
        Insert: {
          key: string;
          name_en: string;
          name_vi: string;
          config_json?: Json;
          sort_order?: number;
        };
        Update: {
          key?: string;
          name_en?: string;
          name_vi?: string;
          config_json?: Json;
          sort_order?: number;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          email: string;
          display_name: string;
          avatar_url: string | null;
          country_code: string;
          locale: LocaleRow;
          plan_tier: PlanTierRow;
          is_verified_creator: boolean;
          marketing_opt_in: boolean;
          accepted_terms_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          display_name: string;
          avatar_url?: string | null;
          country_code?: string;
          locale?: LocaleRow;
          plan_tier?: PlanTierRow;
          is_verified_creator?: boolean;
          marketing_opt_in?: boolean;
          accepted_terms_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          display_name?: string;
          avatar_url?: string | null;
          country_code?: string;
          locale?: LocaleRow;
          plan_tier?: PlanTierRow;
          is_verified_creator?: boolean;
          marketing_opt_in?: boolean;
          accepted_terms_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      folders: {
        Row: {
          id: string;
          owner_id: string;
          name: string;
          parent_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          owner_id: string;
          name: string;
          parent_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          owner_id?: string;
          name?: string;
          parent_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'folders_owner_id_fkey';
            columns: ['owner_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      activities: {
        Row: {
          id: string;
          owner_id: string;
          folder_id: string | null;
          forked_from_id: string | null;
          title: string;
          slug: string;
          instruction: string;
          schema_type: SchemaTypeRow;
          content_json: Json;
          default_template_key: string;
          default_visual_style_key: string;
          font_key: FontKeyRow;
          settings_json: Json;
          visibility: VisibilityRow;
          locale: LocaleRow;
          like_count: number;
          play_count: number;
          search_vector: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          owner_id: string;
          folder_id?: string | null;
          forked_from_id?: string | null;
          title: string;
          slug: string;
          instruction?: string;
          schema_type: SchemaTypeRow;
          content_json: Json;
          default_template_key: string;
          default_visual_style_key?: string;
          font_key?: FontKeyRow;
          settings_json?: Json;
          visibility?: VisibilityRow;
          locale?: LocaleRow;
          like_count?: number;
          play_count?: number;
          search_vector?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          owner_id?: string;
          folder_id?: string | null;
          forked_from_id?: string | null;
          title?: string;
          slug?: string;
          instruction?: string;
          schema_type?: SchemaTypeRow;
          content_json?: Json;
          default_template_key?: string;
          default_visual_style_key?: string;
          font_key?: FontKeyRow;
          settings_json?: Json;
          visibility?: VisibilityRow;
          locale?: LocaleRow;
          like_count?: number;
          play_count?: number;
          search_vector?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'activities_owner_id_fkey';
            columns: ['owner_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'activities_folder_id_fkey';
            columns: ['folder_id'];
            isOneToOne: false;
            referencedRelation: 'folders';
            referencedColumns: ['id'];
          },
        ];
      };
      tags: {
        Row: {
          id: string;
          slug: string;
          category: TagCategoryRow;
          label_vi: string;
          label_en: string;
          sort_order: number;
        };
        Insert: {
          id?: string;
          slug: string;
          category: TagCategoryRow;
          label_vi: string;
          label_en: string;
          sort_order?: number;
        };
        Update: {
          id?: string;
          slug?: string;
          category?: TagCategoryRow;
          label_vi?: string;
          label_en?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      activity_tags: {
        Row: {
          activity_id: string;
          tag_id: string;
        };
        Insert: {
          activity_id: string;
          tag_id: string;
        };
        Update: {
          activity_id?: string;
          tag_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'activity_tags_activity_id_fkey';
            columns: ['activity_id'];
            isOneToOne: false;
            referencedRelation: 'activities';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'activity_tags_tag_id_fkey';
            columns: ['tag_id'];
            isOneToOne: false;
            referencedRelation: 'tags';
            referencedColumns: ['id'];
          },
        ];
      };
      likes: {
        Row: {
          activity_id: string;
          user_id: string;
          created_at: string;
        };
        Insert: {
          activity_id: string;
          user_id: string;
          created_at?: string;
        };
        Update: {
          activity_id?: string;
          user_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      bookmarks: {
        Row: {
          activity_id: string;
          user_id: string;
          created_at: string;
        };
        Insert: {
          activity_id: string;
          user_id: string;
          created_at?: string;
        };
        Update: {
          activity_id?: string;
          user_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      assignments: {
        Row: {
          id: string;
          activity_id: string;
          teacher_id: string;
          access_code: string;
          title: string;
          template_key: string;
          visual_style_key: string;
          font_key: FontKeyRow;
          locked_settings_json: Json;
          registration_mode: RegistrationModeRow;
          deadline_at: string | null;
          show_answers: boolean;
          show_leaderboard: boolean;
          allow_restart: boolean;
          status: AssignmentStatusRow;
          created_at: string;
        };
        Insert: {
          id?: string;
          activity_id: string;
          teacher_id: string;
          access_code: string;
          title: string;
          template_key: string;
          visual_style_key: string;
          font_key?: FontKeyRow;
          locked_settings_json?: Json;
          registration_mode?: RegistrationModeRow;
          deadline_at?: string | null;
          show_answers?: boolean;
          show_leaderboard?: boolean;
          allow_restart?: boolean;
          status?: AssignmentStatusRow;
          created_at?: string;
        };
        Update: {
          id?: string;
          activity_id?: string;
          teacher_id?: string;
          access_code?: string;
          title?: string;
          template_key?: string;
          visual_style_key?: string;
          font_key?: FontKeyRow;
          locked_settings_json?: Json;
          registration_mode?: RegistrationModeRow;
          deadline_at?: string | null;
          show_answers?: boolean;
          show_leaderboard?: boolean;
          allow_restart?: boolean;
          status?: AssignmentStatusRow;
          created_at?: string;
        };
        Relationships: [];
      };
      submissions: {
        Row: {
          id: string;
          assignment_id: string;
          student_name: string;
          score: number;
          max_score: number;
          duration_ms: number;
          item_responses_json: Json;
          submitted_at: string;
        };
        Insert: {
          id?: string;
          assignment_id: string;
          student_name: string;
          score: number;
          max_score: number;
          duration_ms: number;
          item_responses_json?: Json;
          submitted_at?: string;
        };
        Update: {
          id?: string;
          assignment_id?: string;
          student_name?: string;
          score?: number;
          max_score?: number;
          duration_ms?: number;
          item_responses_json?: Json;
          submitted_at?: string;
        };
        Relationships: [];
      };
      rate_limits: {
        Row: {
          key: string;
          count: number;
          window_started_at: string;
          expires_at: string;
        };
        Insert: {
          key: string;
          count?: number;
          window_started_at?: string;
          expires_at: string;
        };
        Update: {
          key?: string;
          count?: number;
          window_started_at?: string;
          expires_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      public_profiles: {
        Row: {
          id: string;
          display_name: string;
          avatar_url: string | null;
          is_verified_creator: boolean;
          created_at: string;
        };
        Relationships: [];
      };
    };
    Functions: {
      check_and_increment_rate_limit: {
        Args: {
          p_key: string;
          p_limit: number;
          p_window_seconds: number;
        };
        Returns: {
          allowed: boolean;
          remaining: number;
          reset_at: string;
        }[];
      };
      get_activity_leaderboard: {
        Args: {
          p_activity_id: string;
        };
        Returns: {
          student_name: string;
          score: number;
          max_score: number;
          duration_ms: number;
          submitted_at: string;
        }[];
      };
      get_assignment_leaderboard: {
        Args: {
          p_access_code: string;
        };
        Returns: {
          student_name: string;
          score: number;
          max_score: number;
          duration_ms: number;
          submitted_at: string;
        }[];
      };
    };
  };
};
