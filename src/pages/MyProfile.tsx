import React, { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { profileService, UserProfile } from "../services/profileService";
import { User, Mail, Phone, Heart, FileText, Shield, Loader2, Save, Edit3, X, Calendar, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";

export default function MyProfile() {
  const { currentUser, logout } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState<Partial<UserProfile>>({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  useEffect(() => {
    async function fetchProfile() {
      if (currentUser) {
        try {
          const data = await profileService.getUserProfile(currentUser.uid);
          setProfile(data);
          setFormData(data || {});
        } catch (error) {
          console.error(error);
        } finally {
          setLoading(false);
        }
      }
    }
    fetchProfile();
  }, [currentUser]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    setSaving(true);
    setMessage({ type: "", text: "" });
    try {
      await profileService.updateUserProfile(currentUser.uid, formData);
      setProfile({ ...(profile as UserProfile), ...formData });
      setEditing(false);
      setMessage({ type: "success", text: "Profile updated successfully." });
    } catch (error) {
      setMessage({ type: "error", text: "Failed to save profile changes." });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-bg-base flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-red-600 animate-spin" />
      </div>
    );
  }

  // Fallback if profile doesn't exist yet but user is logged in
  const displayProfile = profile || {
    email: currentUser?.email || "",
    displayName: currentUser?.displayName || "",
    phone: "",
    favoriteGenre: "",
    bio: "",
    role: "user"
  };

  return (
    <div className="min-h-screen bg-bg-base text-white pt-32 pb-20 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-12">
          <div className="flex items-center gap-6">
            <div className="w-24 h-24 rounded-3xl bg-red-600 flex items-center justify-center border-4 border-white/5 shadow-2xl shadow-red-600/20">
               <User className="w-12 h-12 text-white" />
            </div>
            <div>
               <h1 className="text-4xl font-black italic uppercase tracking-tighter">My Profile</h1>
               <p className="text-white/40 text-[10px] font-black uppercase tracking-[0.2em] mt-2">
                 Account Status: {displayProfile.role || 'User'} Level
               </p>
            </div>
          </div>
          <button 
            onClick={() => {
              if (!editing) setFormData(displayProfile);
              setEditing(!editing);
            }}
            className={`p-4 rounded-2xl border transition-all ${editing ? 'bg-white/5 border-white/10 text-white/40' : 'bg-red-600 border-red-500 text-white shadow-lg shadow-red-600/20'}`}
          >
            {editing ? <X className="w-5 h-5" /> : <Edit3 className="w-5 h-5" />}
          </button>
        </div>

        {message.text && (
          <div className={`mb-8 p-4 rounded-xl text-center font-bold uppercase text-[10px] tracking-[0.2em] ${
            message.type === "success" ? "bg-green-600/10 border border-green-600/30 text-green-500" : "bg-red-600/10 border border-red-600/30 text-red-500"
          }`}>
            {message.text}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-[1fr_2fr] gap-8">
          <div className="space-y-8">
            <section className="bg-white/[0.02] border border-white/5 p-6 rounded-3xl space-y-6">
              <h3 className="text-[10px] font-black text-red-600 uppercase tracking-[0.3em] flex items-center gap-3">
                <Shield className="w-3 h-3" />
                Security
              </h3>
              <div className="space-y-4">
                 <div className="flex items-center gap-3 text-white/60">
                    <Mail className="w-4 h-4" />
                    <span className="text-sm font-medium">{displayProfile.email}</span>
                 </div>
                 <div className="flex items-center gap-3 text-white/60">
                    <Phone className="w-4 h-4" />
                    <span className="text-sm font-medium">{displayProfile.phone || "No phone link"}</span>
                 </div>
              </div>
            </section>

            <Link 
              to="/saved-plans"
              className="w-full py-4 bg-red-600/10 hover:bg-red-600 border border-red-600/20 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] transition-all text-red-500 hover:text-white flex items-center justify-center gap-3 group"
            >
              <Calendar className="w-4 h-4 group-hover:scale-110 transition-transform" />
              My Watch Plans
            </Link>

            <Link 
              to="/saved-guides"
              className="w-full py-4 bg-white/5 hover:bg-red-600 border border-white/10 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] transition-all text-white/40 hover:text-white flex items-center justify-center gap-3 group"
            >
              <ShieldCheck className="w-4 h-4 group-hover:scale-110 transition-transform text-red-600" />
              SafeWatch Archives
            </Link>

            <button 
              onClick={() => logout()}
              className="w-full py-4 bg-white/5 hover:bg-red-600/10 border border-white/10 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] transition-all text-white/40 hover:text-red-500"
            >
              Log Out
            </button>
          </div>

          <form onSubmit={handleUpdate} className="space-y-8">
             <div className="bg-white/[0.02] border border-white/5 p-8 rounded-[40px] space-y-8">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                   <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-white/20 pl-4">Full Name</label>
                      <input 
                        type="text" 
                        value={formData.displayName || ""}
                        onChange={(e) => setFormData({...formData, displayName: e.target.value})}
                        disabled={!editing}
                        placeholder="Your name"
                        className="w-full bg-[#1A1A1A] border border-white/5 focus:border-red-600 rounded-2xl py-4 px-6 text-sm outline-none transition-all disabled:opacity-50"
                      />
                   </div>
                   <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-white/20 pl-4">Favorite Movie Genre</label>
                      <input 
                        type="text" 
                        value={formData.favoriteGenre || ""}
                        onChange={(e) => setFormData({...formData, favoriteGenre: e.target.value})}
                        disabled={!editing}
                        placeholder="e.g. Sci-Fi"
                        className="w-full bg-[#1A1A1A] border border-white/5 focus:border-red-600 rounded-2xl py-4 px-6 text-sm outline-none transition-all disabled:opacity-50"
                      />
                   </div>
                </div>

                <div className="space-y-2">
                   <label className="text-[10px] font-black uppercase tracking-widest text-white/20 pl-4">Phone Number</label>
                   <input 
                     type="text" 
                     value={formData.phone || ""}
                     onChange={(e) => setFormData({...formData, phone: e.target.value})}
                     disabled={!editing}
                     placeholder="+1 (000) 000-0000"
                     className="w-full bg-[#1A1A1A] border border-white/5 focus:border-red-600 rounded-2xl py-4 px-6 text-sm outline-none transition-all disabled:opacity-50"
                   />
                </div>

                <div className="space-y-2">
                   <label className="text-[10px] font-black uppercase tracking-widest text-white/20 pl-4">About Me</label>
                   <textarea 
                     rows={4}
                     value={formData.bio || ""}
                     onChange={(e) => setFormData({...formData, bio: e.target.value})}
                     disabled={!editing}
                     placeholder="Tell us about yourself..."
                     className="w-full bg-[#1A1A1A] border border-white/5 focus:border-red-600 rounded-2xl py-4 px-6 text-sm outline-none transition-all disabled:opacity-50 resize-none"
                   />
                </div>

                {editing && (
                  <button 
                    disabled={saving}
                    type="submit"
                    className="w-full bg-red-600 hover:bg-red-700 py-4 rounded-2xl font-black text-xs uppercase tracking-[0.3em] shadow-xl shadow-red-600/20 transition-all flex items-center justify-center gap-3 active:scale-95"
                  >
                    {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                    Save Changes
                  </button>
                )}
             </div>
          </form>
        </div>
      </div>
    </div>
  );
}
