export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      bills: {
        Row: {
          amount: number;
          category_id: string | null;
          created_at: string;
          due_day: number;
          family_id: string;
          icon: string;
          id: string;
          is_active: boolean;
          name: string;
          next_due_date: string;
          recurrence: string;
          wallet_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          category_id?: string | null;
          created_at?: string;
          due_day: number;
          family_id: string;
          icon?: string;
          id?: string;
          is_active?: boolean;
          name: string;
          next_due_date: string;
          recurrence?: string;
          wallet_id?: string | null;
        };
        Update: {
          amount?: number;
          category_id?: string | null;
          created_at?: string;
          due_day?: number;
          family_id?: string;
          icon?: string;
          id?: string;
          is_active?: boolean;
          name?: string;
          next_due_date?: string;
          recurrence?: string;
          wallet_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "bills_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bills_family_id_fkey";
            columns: ["family_id"];
            isOneToOne: false;
            referencedRelation: "families";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bills_wallet_id_fkey";
            columns: ["wallet_id"];
            isOneToOne: false;
            referencedRelation: "wallet_balances";
            referencedColumns: ["wallet_id"];
          },
          {
            foreignKeyName: "bills_wallet_id_fkey";
            columns: ["wallet_id"];
            isOneToOne: false;
            referencedRelation: "wallets";
            referencedColumns: ["id"];
          },
        ];
      };
      budgets: {
        Row: {
          amount: number;
          category_id: string;
          created_at: string;
          family_id: string;
          id: string;
          month: string;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          category_id: string;
          created_at?: string;
          family_id: string;
          id?: string;
          month: string;
        };
        Update: {
          amount?: number;
          category_id?: string;
          created_at?: string;
          family_id?: string;
          id?: string;
          month?: string;
        };
        Relationships: [
          {
            foreignKeyName: "budgets_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "budgets_family_id_fkey";
            columns: ["family_id"];
            isOneToOne: false;
            referencedRelation: "families";
            referencedColumns: ["id"];
          },
        ];
      };
      categories: {
        Row: {
          bucket: Database["public"]["Enums"]["budget_bucket"] | null;
          color: string | null;
          created_at: string;
          family_id: string;
          icon: string;
          id: string;
          is_archived: boolean;
          kind: Database["public"]["Enums"]["category_kind"];
          name: string;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          bucket?: Database["public"]["Enums"]["budget_bucket"] | null;
          color?: string | null;
          created_at?: string;
          family_id: string;
          icon?: string;
          id?: string;
          is_archived?: boolean;
          kind: Database["public"]["Enums"]["category_kind"];
          name: string;
          sort_order?: number;
        };
        Update: {
          bucket?: Database["public"]["Enums"]["budget_bucket"] | null;
          color?: string | null;
          created_at?: string;
          family_id?: string;
          icon?: string;
          id?: string;
          is_archived?: boolean;
          kind?: Database["public"]["Enums"]["category_kind"];
          name?: string;
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: "categories_family_id_fkey";
            columns: ["family_id"];
            isOneToOne: false;
            referencedRelation: "families";
            referencedColumns: ["id"];
          },
        ];
      };
      families: {
        Row: {
          allocation: NonNullable<Json>;
          created_at: string;
          id: string;
          invite_code: string;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          allocation?: NonNullable<Json>;
          created_at?: string;
          id?: string;
          invite_code?: string;
          name: string;
        };
        Update: {
          allocation?: NonNullable<Json>;
          created_at?: string;
          id?: string;
          invite_code?: string;
          name?: string;
        };
        Relationships: [];
      };
      join_attempts: {
        Row: {
          attempted_at: string;
          id: number;
          success: boolean;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          attempted_at?: string;
          id?: never;
          success: boolean;
          user_id: string;
        };
        Update: {
          attempted_at?: string;
          id?: never;
          success?: boolean;
          user_id?: string;
        };
        Relationships: [];
      };
      members: {
        Row: {
          avatar_color: string;
          created_at: string;
          display_name: string;
          family_id: string;
          id: string;
          role: Database["public"]["Enums"]["member_role"];
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          avatar_color?: string;
          created_at?: string;
          display_name: string;
          family_id: string;
          id?: string;
          role?: Database["public"]["Enums"]["member_role"];
          user_id?: string | null;
        };
        Update: {
          avatar_color?: string;
          created_at?: string;
          display_name?: string;
          family_id?: string;
          id?: string;
          role?: Database["public"]["Enums"]["member_role"];
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "members_family_id_fkey";
            columns: ["family_id"];
            isOneToOne: false;
            referencedRelation: "families";
            referencedColumns: ["id"];
          },
        ];
      };
      transactions: {
        Row: {
          amount: number;
          category_id: string | null;
          created_at: string;
          created_by: string | null;
          family_id: string;
          id: string;
          member_id: string | null;
          note: string | null;
          occurred_at: string;
          receipt_path: string | null;
          to_wallet_id: string | null;
          type: Database["public"]["Enums"]["txn_type"];
          updated_at: string;
          wallet_id: string;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          category_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          family_id: string;
          id?: string;
          member_id?: string | null;
          note?: string | null;
          occurred_at?: string;
          receipt_path?: string | null;
          to_wallet_id?: string | null;
          type: Database["public"]["Enums"]["txn_type"];
          updated_at?: string;
          wallet_id: string;
        };
        Update: {
          amount?: number;
          category_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          family_id?: string;
          id?: string;
          member_id?: string | null;
          note?: string | null;
          occurred_at?: string;
          receipt_path?: string | null;
          to_wallet_id?: string | null;
          type?: Database["public"]["Enums"]["txn_type"];
          updated_at?: string;
          wallet_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "transactions_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "transactions_family_id_fkey";
            columns: ["family_id"];
            isOneToOne: false;
            referencedRelation: "families";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "transactions_member_id_fkey";
            columns: ["member_id"];
            isOneToOne: false;
            referencedRelation: "members";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "transactions_to_wallet_id_fkey";
            columns: ["to_wallet_id"];
            isOneToOne: false;
            referencedRelation: "wallet_balances";
            referencedColumns: ["wallet_id"];
          },
          {
            foreignKeyName: "transactions_to_wallet_id_fkey";
            columns: ["to_wallet_id"];
            isOneToOne: false;
            referencedRelation: "wallets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "transactions_wallet_id_fkey";
            columns: ["wallet_id"];
            isOneToOne: false;
            referencedRelation: "wallet_balances";
            referencedColumns: ["wallet_id"];
          },
          {
            foreignKeyName: "transactions_wallet_id_fkey";
            columns: ["wallet_id"];
            isOneToOne: false;
            referencedRelation: "wallets";
            referencedColumns: ["id"];
          },
        ];
      };
      wallets: {
        Row: {
          created_at: string;
          family_id: string;
          icon: string | null;
          id: string;
          is_archived: boolean;
          name: string;
          opening_balance: number;
          sort_order: number;
          type: Database["public"]["Enums"]["wallet_type"];
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          family_id: string;
          icon?: string | null;
          id?: string;
          is_archived?: boolean;
          name: string;
          opening_balance?: number;
          sort_order?: number;
          type: Database["public"]["Enums"]["wallet_type"];
        };
        Update: {
          created_at?: string;
          family_id?: string;
          icon?: string | null;
          id?: string;
          is_archived?: boolean;
          name?: string;
          opening_balance?: number;
          sort_order?: number;
          type?: Database["public"]["Enums"]["wallet_type"];
        };
        Relationships: [
          {
            foreignKeyName: "wallets_family_id_fkey";
            columns: ["family_id"];
            isOneToOne: false;
            referencedRelation: "families";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      wallet_balances: {
        Row: {
          balance: number | null;
          family_id: string;
          wallet_id: string;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "wallets_family_id_fkey";
            columns: ["family_id"];
            isOneToOne: false;
            referencedRelation: "families";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Functions: {
      create_family: {
        Args: { p_display_name: string; p_family_name: string };
        Returns: string;
      };
      is_family_owner: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_valid_allocation: { Args: { a: Json }; Returns: boolean };
      join_family: {
        Args: { p_display_name: string; p_invite_code: string };
        Returns: string;
      };
      month_range: {
        Args: { p_end_month?: string; p_months: number };
        Returns: {
          month: string;
        }[];
      };
      monthly_totals: {
        Args: { p_end_month?: string; p_months?: number };
        Returns: {
          expense: number;
          income: number;
          month: string;
        }[];
      };
      my_family_id: { Args: Record<PropertyKey, never>; Returns: string };
      net_worth_series: {
        Args: { p_end_month?: string; p_months?: number };
        Returns: {
          month: string;
          net_worth: number;
        }[];
      };
      pay_bill: {
        Args: {
          p_amount: number;
          p_bill_id: string;
          p_category_id: string;
          p_due: string;
          p_member_id: string;
          p_next: string;
          p_occurred_at: string;
          p_wallet_id: string;
        };
        Returns: undefined;
      };
      regenerate_invite_code: {
        Args: Record<PropertyKey, never>;
        Returns: string;
      };
    };
    Enums: {
      budget_bucket: "kebutuhan" | "keinginan" | "tabungan" | "investasi";
      category_kind: "expense" | "income";
      member_role: "owner" | "member";
      txn_type: "expense" | "income" | "transfer";
      wallet_type: "cash" | "bank" | "ewallet" | "investment" | "savings";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      budget_bucket: ["kebutuhan", "keinginan", "tabungan", "investasi"],
      category_kind: ["expense", "income"],
      member_role: ["owner", "member"],
      txn_type: ["expense", "income", "transfer"],
      wallet_type: ["cash", "bank", "ewallet", "investment", "savings"],
    },
  },
} as const;
