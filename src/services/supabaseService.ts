import { supabase } from '../lib/supabase';
import { Merchant, Area, Parcel, User } from '../types';

export const supabaseService = {
  // Merchants
  async getMerchants() {
    const { data, error } = await supabase.from('merchants').select('*');
    if (error) throw error;
    return data as Merchant[];
  },
  async saveMerchant(merchant: Merchant) {
    const { error } = await supabase.from('merchants').upsert(merchant);
    if (error) throw error;
  },
  async deleteMerchant(id: string) {
    const { error } = await supabase.from('merchants').delete().eq('id', id);
    if (error) throw error;
  },

  // Areas
  async getAreas() {
    const { data, error } = await supabase.from('areas').select('*');
    if (error) throw error;
    return data as Area[];
  },
  async saveArea(area: Area) {
    const { error } = await supabase.from('areas').upsert(area);
    if (error) throw error;
  },
  async saveAreas(areas: Area[]) {
    const { error } = await supabase.from('areas').upsert(areas);
    if (error) throw error;
  },
  async deleteArea(id: string) {
    const { error } = await supabase.from('areas').delete().eq('id', id);
    if (error) throw error;
  },

  // Parcels
  async getParcels() {
    const { data, error } = await supabase.from('parcels').select('*').order('date', { ascending: false });
    if (error) throw error;
    return data as Parcel[];
  },
  async saveParcel(parcel: Parcel) {
    const { error } = await supabase.from('parcels').upsert(parcel);
    if (error) throw error;
  },
  async deleteParcel(id: string) {
    const { error } = await supabase.from('parcels').delete().eq('id', id);
    if (error) throw error;
  },

  // Users
  async getUsers() {
    const { data, error } = await supabase.from('users').select('*');
    if (error) throw error;
    return data as User[];
  },
  async saveUser(user: User) {
    const { error } = await supabase.from('users').upsert(user);
    if (error) throw error;
  }
};
