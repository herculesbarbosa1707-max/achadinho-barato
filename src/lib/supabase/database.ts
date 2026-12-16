export type AffiliateNetwork =
  | "shopee"
  | "mercado_livre"
  | "amazon"
  | "magalu"
  | "other";

export type Category = {
  id: string;
  name: string;
  slug: string;
  created_at: string;
};

export type Product = {
  id: string;
  title: string;
  slug: string;
  description: string;
  image_url: string | null;
  original_price: number | null;
  current_price: number;
  affiliate_url: string;
  affiliate_network: AffiliateNetwork;
  category_id: string | null;
  is_active: boolean;
  external_id?: string | null;
  commission_rate?: number | null;
  rating?: number | null;
  sales?: number | null;
  source_keyword?: string | null;
  coupon_code?: string | null;
  coupon_note?: string | null;
  created_at: string;
  updated_at: string;
  categories?: Category | null;
};

export type PostDraft = {
  id: string;
  product_id: string | null;
  channel: "threads" | "instagram" | "facebook";
  text: string;
  image_url: string | null;
  link: string;
  status: "pendente" | "aprovado" | "postado" | "descartado";
  price_drop_percent: number | null;
  created_at: string;
  updated_at: string;
  products?: { title: string } | null;
};

export type PriceHistory = {
  id: string;
  product_id: string;
  price: number;
  recorded_at: string;
};

export type Click = {
  id: string;
  product_id: string;
  clicked_at: string;
  referrer: string | null;
  user_agent: string | null;
};


export type Relationship = {
  foreignKeyName: string;
  columns: string[];
  isOneToOne: boolean;
  referencedRelation: string;
  referencedColumns: string[];
};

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
      profiles: {
        Row: { id: string; email: string; role: string; created_at: string };
        Insert: { id: string; email: string; role?: string; created_at?: string };
        Update: { id?: string; email?: string; role?: string; created_at?: string };
        Relationships: Relationship[];
      };
      categories: {
        Row: Category;
        Insert: { id?: string; name: string; slug: string; created_at?: string };
        Update: { id?: string; name?: string; slug?: string; created_at?: string };
        Relationships: Relationship[];
      };
      products: {
        Row: Product;
        Insert: {
          id?: string;
          title: string;
          slug: string;
          description?: string;
          image_url?: string | null;
          original_price?: number | null;
          current_price: number;
          affiliate_url: string;
          affiliate_network?: AffiliateNetwork;
          category_id?: string | null;
          is_active?: boolean;
          external_id?: string | null;
          commission_rate?: number | null;
          rating?: number | null;
          sales?: number | null;
          source_keyword?: string | null;
          coupon_code?: string | null;
          coupon_note?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          slug?: string;
          description?: string;
          image_url?: string | null;
          original_price?: number | null;
          current_price?: number;
          affiliate_url?: string;
          affiliate_network?: AffiliateNetwork;
          category_id?: string | null;
          is_active?: boolean;
          external_id?: string | null;
          commission_rate?: number | null;
          rating?: number | null;
          sales?: number | null;
          source_keyword?: string | null;
          coupon_code?: string | null;
          coupon_note?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      price_history: {
        Row: PriceHistory;
        Insert: { id?: string; product_id: string; price: number; recorded_at?: string };
        Update: { id?: string; product_id?: string; price?: number; recorded_at?: string };
        Relationships: [
          {
            foreignKeyName: "price_history_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      clicks: {
        Row: Click;
        Insert: {
          id?: string;
          product_id: string;
          clicked_at?: string;
          referrer?: string | null;
          user_agent?: string | null;
        };
        Update: {
          id?: string;
          product_id?: string;
          clicked_at?: string;
          referrer?: string | null;
          user_agent?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "clicks_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      post_drafts: {
        Row: PostDraft;
        Insert: {
          id?: string;
          product_id?: string | null;
          channel: "threads" | "instagram" | "facebook";
          text: string;
          image_url?: string | null;
          link: string;
          status?: "pendente" | "aprovado" | "postado" | "descartado";
          price_drop_percent?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          product_id?: string | null;
          channel?: "threads" | "instagram" | "facebook";
          text?: string;
          image_url?: string | null;
          link?: string;
          status?: "pendente" | "aprovado" | "postado" | "descartado";
          price_drop_percent?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: Relationship[];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
    };
    Enums: {
      affiliate_network: AffiliateNetwork;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
