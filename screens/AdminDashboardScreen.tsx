import React, { useState, useCallback, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, FlatList,
  ActivityIndicator, RefreshControl, Modal, ScrollView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { COLORS, SHADOWS } from '../lib/theme';
import { getAdminComplaints, subscribeToComplaints } from '../lib/storage';
import { getCategoryIcon, getCategoryColor, getCategoryBg, getPriorityColor, getPriorityBg } from '../lib/ai';
import { getAdminUnreadCount } from '../lib/notification';
import type { AdminUser, Complaint } from '../lib/storage';

const AB = '#1A237E';
const STATUS_OPTIONS = ['All','Pending','In Progress','Completed'];
const PRIORITY_OPTIONS = ['All','Urgent','Normal'];
const CATEGORY_OPTIONS = ['All','Garbage','Water','Electricity','Safety','Road','Other'];
const WARD_OPTIONS = [0,...Array.from({length:20},(_,i)=>i+1)];

function sc(s:string){switch(s){case 'Pending':return '#FF8F00';case 'In Progress':return '#1565C0';case 'Completed':return '#2E7D32';default:return '#888';}}
function sb(s:string){switch(s){case 'Pending':return '#FFF3E0';case 'In Progress':return '#E3F2FD';case 'Completed':return '#E8F5E9';default:return '#F5F5F5';}}
function fd(d:string){const x=new Date(d);return x.toLocaleDateString('en-IN',{day:'2-digit',month:'short'})+', '+x.toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit',hour12:true});}

interface Props { admin: AdminUser; onLogout: () => void; onViewComplaint: (c: Complaint) => void; onNavigateVendors?: () => void; onNavigateRulebook?: () => void; onNavigateAnalytics?: () => void; }

export default function AdminDashboardScreen({ admin, onLogout, onViewComplaint, onNavigateVendors, onNavigateRulebook, onNavigateAnalytics }: Props) {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [fW, setFW] = useState<number|null>(null);
  const [fS, setFS] = useState<string|null>(null);
  const [fP, setFP] = useState<string|null>(null);
  const [fC, setFC] = useState<string|null>(null);
  const [fE, setFE] = useState<boolean|null>(null);
  const [fU, setFU] = useState<boolean|null>(null);
  const [showFilter, setShowFilter] = useState(false);
  const [tW, setTW] = useState<number|null>(null);
  const [tS, setTS] = useState<string|null>(null);
  const [tP, setTP] = useState<string|null>(null);
  const [tC, setTC] = useState<string|null>(null);
  const [tE, setTE] = useState<boolean|null>(null);
  const [tU, setTU] = useState<boolean|null>(null);
  const [adminUnread, setAdminUnread] = useState(0);

  const load = useCallback(async () => {
    try {
      const data = await getAdminComplaints({ ward_number: fW, status: fS, priority: fP, category: fC, escalated: fE, sort_by_upvotes: fU });
      setComplaints(data);
      setAdminUnread(await getAdminUnreadCount());
    } catch (e) { console.error(e); }
    finally { setLoading(false); setRefreshing(false); }
  }, [fW, fS, fP, fC, fE, fU]);

  useEffect(() => { setLoading(true); load(); }, [load]);
  // Auto-refresh every 10s
  useEffect(() => { const i = setInterval(load, 10000); return () => clearInterval(i); }, [load]);
  useEffect(() => {
    const unsubscribe = subscribeToComplaints(load);
    return unsubscribe;
  }, [load]);

  const af = (fW?1:0)+(fS?1:0)+(fP?1:0)+(fC?1:0)+(fE?1:0)+(fU?1:0);
  const stats = {
    total: complaints.length,
    escalated: complaints.filter(c=>c.escalated).length,
    urgent: complaints.filter(c=>c.priority==='Urgent').length,
    pending: complaints.filter(c=>c.status==='Pending').length,
  };

  const renderRow = ({ item }: { item: Complaint }) => {
    const sColor = sc(item.status); const sBg = sb(item.status);
    const cColor = item.category?getCategoryColor(item.category):'#888';
    const cBg = item.category?getCategoryBg(item.category):'#F5F5F5';
    const cIcon = item.category?getCategoryIcon(item.category):'help-outline';
    const pColor = item.priority?getPriorityColor(item.priority):'#888';
    const pBg = item.priority?getPriorityBg(item.priority):'#F5F5F5';
    const isU = item.priority==='Urgent'; const isE = item.escalated;
    return (
      <TouchableOpacity style={[styles.row, isE && styles.rowEscalated, isU && !isE && styles.rowUrgent]} onPress={()=>onViewComplaint(item)} activeOpacity={0.7}>
        <View style={styles.rowTop}>
          <View style={styles.rowTopL}>
            <Text style={styles.cId}>#{item.id.slice(-6).toUpperCase()}</Text>
            {isE && <View style={styles.escBadge}><Ionicons name="arrow-up-circle" size={11} color="#C62828" /><Text style={styles.escText}>ESCALATED</Text></View>}
            {isU && !isE && <View style={styles.urgBadge}><Ionicons name="alert-circle" size={11} color="#C62828" /><Text style={styles.urgText}>URGENT</Text></View>}
          </View>
          <View style={[styles.sPill, { backgroundColor: sBg }]}>
            <View style={[styles.sDot, { backgroundColor: sColor }]} />
            <Text style={[styles.sPillT, { color: sColor }]}>{item.status}</Text>
          </View>
        </View>
        <Text style={styles.cText} numberOfLines={2}>{item.text}</Text>
        <View style={styles.tags}>
          {item.category && <View style={[styles.tag,{backgroundColor:cBg}]}><MaterialIcons name={cIcon as any} size={11} color={cColor}/><Text style={[styles.tagT,{color:cColor}]}>{item.category}</Text></View>}
          {item.priority && <View style={[styles.tag,{backgroundColor:pBg}]}><Ionicons name={isU?'alert-circle':'checkmark-circle'} size={11} color={pColor}/><Text style={[styles.tagT,{color:pColor}]}>{item.priority}</Text></View>}
          {item.voice_url && <View style={[styles.tag,{backgroundColor:'#EDE7F6'}]}><Ionicons name="mic" size={11} color="#7C4DFF"/><Text style={[styles.tagT,{color:'#7C4DFF'}]}>Voice</Text></View>}
        </View>
        <View style={styles.meta}>
          <View style={styles.metaI}><Ionicons name="location" size={12} color={COLORS.textLight}/><Text style={styles.metaT}>Ward {item.ward_number}</Text></View>
          <View style={styles.metaI}><Ionicons name="time-outline" size={12} color={COLORS.textLight}/><Text style={styles.metaT}>{fd(item.created_at)}</Text></View>
          {(item.upvote_count||0)>0 && <View style={styles.metaI}><Ionicons name="arrow-up-circle" size={12} color="#1B5E20"/><Text style={[styles.metaT,{color:'#1B5E20',fontWeight:'700'}]}>{item.upvote_count} votes</Text></View>}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.hTop}>
          <View style={styles.hLeft}>
            <View style={styles.avatar}><MaterialIcons name="admin-panel-settings" size={22} color={COLORS.white}/></View>
            <View><Text style={styles.aName}>{admin.name}</Text><Text style={styles.aRole}>{admin.role==='chairman'?'Chairman':'Ward Member'}</Text></View>
          </View>
          <View style={{flexDirection:'row',gap:8}}>
            {onNavigateRulebook && <TouchableOpacity style={styles.logBtn} onPress={onNavigateRulebook}><MaterialIcons name="menu-book" size={20} color={COLORS.white}/></TouchableOpacity>}
            {onNavigateVendors && <TouchableOpacity style={styles.logBtn} onPress={onNavigateVendors}><MaterialIcons name="store" size={20} color={COLORS.white}/></TouchableOpacity>}
            <View style={{flexDirection:'row',gap:8}}>
            {onNavigateAnalytics && <TouchableOpacity style={styles.logBtn} onPress={onNavigateAnalytics}><Ionicons name="bar-chart" size={20} color={COLORS.white}/></TouchableOpacity>}
            <TouchableOpacity style={styles.logBtn} onPress={onLogout}><Ionicons name="log-out-outline" size={20} color={COLORS.white}/></TouchableOpacity>
          </View>
          </View>
        </View>
      </View>
      <View style={styles.statsRow}>
        <View style={[styles.stat,{borderTopColor:AB}]}><Text style={[styles.statN,{color:AB}]}>{stats.total}</Text><Text style={styles.statL}>Total</Text></View>
        <View style={[styles.stat,{borderTopColor:'#B71C1C'}]}><Text style={[styles.statN,{color:'#B71C1C'}]}>{stats.escalated}</Text><Text style={styles.statL}>Escalated</Text></View>
        <View style={[styles.stat,{borderTopColor:'#C62828'}]}><Text style={[styles.statN,{color:'#C62828'}]}>{stats.urgent}</Text><Text style={styles.statL}>Urgent</Text></View>
        <View style={[styles.stat,{borderTopColor:'#FF8F00'}]}><Text style={[styles.statN,{color:'#FF8F00'}]}>{stats.pending}</Text><Text style={styles.statL}>Pending</Text></View>
      </View>
      <View style={styles.filterBar}>
        <View style={{flexDirection:'row',alignItems:'center',gap:6}}><View style={styles.liveDot}/><Text style={styles.secTitle}>Live Dashboard</Text></View>
        <TouchableOpacity style={styles.filterBtn} onPress={()=>{setTW(fW);setTS(fS);setTP(fP);setTC(fC);setTE(fE);setShowFilter(true);}}>
          <Ionicons name="filter" size={16} color={AB}/><Text style={styles.filterBtnT}>Filters</Text>
          {af>0 && <View style={styles.fBadge}><Text style={styles.fBadgeT}>{af}</Text></View>}
        </TouchableOpacity>
      </View>
      {af>0 && (
        <View style={styles.activeF}>
          {fW&&<View style={styles.aChip}><Text style={styles.aChipT}>Ward {fW}</Text><TouchableOpacity onPress={()=>setFW(null)}><Ionicons name="close-circle" size={15} color={AB}/></TouchableOpacity></View>}
          {fS&&<View style={styles.aChip}><Text style={styles.aChipT}>{fS}</Text><TouchableOpacity onPress={()=>setFS(null)}><Ionicons name="close-circle" size={15} color={AB}/></TouchableOpacity></View>}
          {fP&&<View style={[styles.aChip,fP==='Urgent'&&{backgroundColor:'#FFEBEE'}]}><Text style={[styles.aChipT,fP==='Urgent'&&{color:'#C62828'}]}>{fP}</Text><TouchableOpacity onPress={()=>setFP(null)}><Ionicons name="close-circle" size={15} color={fP==='Urgent'?'#C62828':AB}/></TouchableOpacity></View>}
          {fC&&<View style={styles.aChip}><Text style={styles.aChipT}>{fC}</Text><TouchableOpacity onPress={()=>setFC(null)}><Ionicons name="close-circle" size={15} color={AB}/></TouchableOpacity></View>}
          {fE&&<View style={[styles.aChip,{backgroundColor:'#FFEBEE'}]}><Text style={[styles.aChipT,{color:'#C62828'}]}>Escalated</Text><TouchableOpacity onPress={()=>setFE(null)}><Ionicons name="close-circle" size={15} color="#C62828"/></TouchableOpacity></View>}
          {fU&&<View style={[styles.aChip,{backgroundColor:'#E8F5E9'}]}><Text style={[styles.aChipT,{color:'#1B5E20'}]}>Most Upvoted</Text><TouchableOpacity onPress={()=>setFU(null)}><Ionicons name="close-circle" size={15} color="#1B5E20"/></TouchableOpacity></View>}
          <TouchableOpacity onPress={()=>{setFW(null);setFS(null);setFP(null);setFC(null);setFE(null);setFU(null);}}><Text style={styles.clearAll}>Clear</Text></TouchableOpacity>
        </View>
      )}
      {loading?<View style={styles.loadC}><ActivityIndicator size="large" color={AB}/></View>:(
        <FlatList data={complaints} keyExtractor={i=>i.id} renderItem={renderRow}
          contentContainerStyle={[styles.listC,complaints.length===0&&styles.listE]}
          ListEmptyComponent={()=><View style={styles.empty}><MaterialIcons name="search-off" size={48} color={COLORS.textLight}/><Text style={styles.emptyT}>No complaints found</Text></View>}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={()=>{setRefreshing(true);load();}} colors={[AB]}/>}
          showsVerticalScrollIndicator={false}
        />
      )}
      <Modal visible={showFilter} transparent animationType="slide" onRequestClose={()=>setShowFilter(false)}>
        <View style={styles.mOverlay}><View style={styles.mContent}>
          <View style={styles.mHeader}><Text style={styles.mTitle}>Filter Complaints</Text><TouchableOpacity onPress={()=>setShowFilter(false)}><Ionicons name="close" size={24} color={COLORS.text}/></TouchableOpacity></View>
          <ScrollView style={styles.mBody} showsVerticalScrollIndicator={false}>
            <Text style={styles.fLabel}>Sort</Text>
            <View style={styles.fChips}>
              <TouchableOpacity style={[styles.chip,!tU&&styles.chipA]} onPress={()=>setTU(null)}><Text style={[styles.chipT,!tU&&styles.chipTA]}>Default</Text></TouchableOpacity>
              <TouchableOpacity style={[styles.chip,tU===true&&{backgroundColor:'#1B5E20',borderColor:'#1B5E20'}]} onPress={()=>setTU(tU?null:true)}>
                <Ionicons name="arrow-up-circle" size={14} color={tU?'#fff':'#1B5E20'}/><Text style={[styles.chipT,tU&&styles.chipTA]}>Most Upvoted</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.fLabel}>Escalation</Text>
            <View style={styles.fChips}>
              <TouchableOpacity style={[styles.chip,!tE&&styles.chipA]} onPress={()=>setTE(null)}><Text style={[styles.chipT,!tE&&styles.chipTA]}>All</Text></TouchableOpacity>
              <TouchableOpacity style={[styles.chip,tE===true&&{backgroundColor:'#C62828',borderColor:'#C62828'}]} onPress={()=>setTE(tE?null:true)}>
                <Ionicons name="arrow-up-circle" size={14} color={tE?'#fff':'#C62828'}/><Text style={[styles.chipT,tE&&styles.chipTA]}>Escalated Only</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.fLabel}>Priority</Text>
            <View style={styles.fChips}>
              {PRIORITY_OPTIONS.map(p=>{const a=p==='All'?!tP:tP===p;const u=p==='Urgent';return(
                <TouchableOpacity key={p} style={[styles.chip,a&&(u?{backgroundColor:'#C62828',borderColor:'#C62828'}:styles.chipA)]} onPress={()=>setTP(p==='All'?null:p)}>
                  {u&&<Ionicons name="alert-circle" size={14} color={a?'#fff':'#C62828'}/>}<Text style={[styles.chipT,a&&styles.chipTA]}>{p}</Text>
                </TouchableOpacity>);})}
            </View>
            <Text style={styles.fLabel}>Category</Text>
            <View style={styles.fChips}>{CATEGORY_OPTIONS.map(c=>{const a=c==='All'?!tC:tC===c;return(
              <TouchableOpacity key={c} style={[styles.chip,a&&styles.chipA]} onPress={()=>setTC(c==='All'?null:c)}><Text style={[styles.chipT,a&&styles.chipTA]}>{c}</Text></TouchableOpacity>);})}</View>
            <Text style={styles.fLabel}>Status</Text>
            <View style={styles.fChips}>{STATUS_OPTIONS.map(s=>{const a=s==='All'?!tS:tS===s;return(
              <TouchableOpacity key={s} style={[styles.chip,a&&styles.chipA]} onPress={()=>setTS(s==='All'?null:s)}><Text style={[styles.chipT,a&&styles.chipTA]}>{s}</Text></TouchableOpacity>);})}</View>
            <Text style={styles.fLabel}>Ward</Text>
            <View style={styles.wGrid}>{WARD_OPTIONS.map(w=>{const a=w===0?!tW:tW===w;return(
              <TouchableOpacity key={w} style={[styles.wChip,a&&styles.wChipA]} onPress={()=>setTW(w===0?null:w)}><Text style={[styles.wChipT,a&&styles.wChipTA]}>{w===0?'All':w}</Text></TouchableOpacity>);})}</View>
          </ScrollView>
          <View style={styles.mFooter}>
            <TouchableOpacity style={styles.clearBtn} onPress={()=>{setTW(null);setTS(null);setTP(null);setTC(null);setTE(null);setTU(null);}}><Text style={styles.clearBtnT}>Clear All</Text></TouchableOpacity>
            <TouchableOpacity style={styles.applyBtn} onPress={()=>{setFW(tW);setFS(tS);setFP(tP);setFC(tC);setFE(tE);setFU(tU);setShowFilter(false);}}><Text style={styles.applyBtnT}>Apply</Text></TouchableOpacity>
          </View>
        </View></View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container:{flex:1,backgroundColor:'#F4F6FA'},
  header:{backgroundColor:AB,paddingHorizontal:20,paddingTop:8,paddingBottom:20},
  hTop:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  hLeft:{flexDirection:'row',alignItems:'center',gap:12},
  avatar:{width:42,height:42,borderRadius:21,backgroundColor:'rgba(255,255,255,0.2)',alignItems:'center',justifyContent:'center'},
  aName:{fontSize:16,fontWeight:'700',color:COLORS.white},
  aRole:{fontSize:12,color:'rgba(255,255,255,0.7)',marginTop:1},
  logBtn:{width:38,height:38,borderRadius:19,backgroundColor:'rgba(255,255,255,0.15)',alignItems:'center',justifyContent:'center'},
  statsRow:{flexDirection:'row',paddingHorizontal:16,gap:7,marginTop:-10,marginBottom:8},
  stat:{flex:1,backgroundColor:COLORS.white,borderRadius:12,padding:10,alignItems:'center',borderTopWidth:3,...SHADOWS.small},
  statN:{fontSize:20,fontWeight:'800'},
  statL:{fontSize:10,color:COLORS.textSecondary,fontWeight:'600',marginTop:1},
  filterBar:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:20,paddingVertical:10},
  liveDot:{width:7,height:7,borderRadius:4,backgroundColor:'#4CAF50'},
  secTitle:{fontSize:16,fontWeight:'700',color:COLORS.text},
  filterBtn:{flexDirection:'row',alignItems:'center',gap:5,backgroundColor:COLORS.white,paddingHorizontal:12,paddingVertical:7,borderRadius:8,borderWidth:1,borderColor:'#D0D5E0'},
  filterBtnT:{fontSize:13,fontWeight:'600',color:AB},
  fBadge:{backgroundColor:AB,width:18,height:18,borderRadius:9,alignItems:'center',justifyContent:'center'},
  fBadgeT:{color:COLORS.white,fontSize:10,fontWeight:'700'},
  activeF:{flexDirection:'row',alignItems:'center',paddingHorizontal:20,paddingBottom:6,gap:6,flexWrap:'wrap'},
  aChip:{flexDirection:'row',alignItems:'center',gap:3,backgroundColor:'#E8EAF6',paddingHorizontal:8,paddingVertical:4,borderRadius:6},
  aChipT:{fontSize:11,fontWeight:'600',color:AB},
  clearAll:{fontSize:11,fontWeight:'600',color:COLORS.error},
  loadC:{flex:1,alignItems:'center',justifyContent:'center'},
  listC:{paddingHorizontal:16,paddingBottom:30},
  listE:{flex:1},
  row:{backgroundColor:COLORS.white,borderRadius:12,padding:14,marginBottom:9,...SHADOWS.small},
  rowEscalated:{borderLeftWidth:3,borderLeftColor:'#C62828',backgroundColor:'#FFF8F8'},
  rowUrgent:{borderLeftWidth:3,borderLeftColor:'#FF8F00'},
  rowTop:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:6},
  rowTopL:{flexDirection:'row',alignItems:'center',gap:6},
  cId:{fontSize:12,fontWeight:'700',color:AB,fontFamily:Platform.OS==='web'?'monospace':undefined},
  escBadge:{flexDirection:'row',alignItems:'center',gap:2,backgroundColor:'#FFEBEE',paddingHorizontal:5,paddingVertical:1,borderRadius:4},
  escText:{fontSize:8,fontWeight:'800',color:'#C62828'},
  urgBadge:{flexDirection:'row',alignItems:'center',gap:2,backgroundColor:'#FFF3E0',paddingHorizontal:5,paddingVertical:1,borderRadius:4},
  urgText:{fontSize:8,fontWeight:'800',color:'#E65100'},
  sPill:{flexDirection:'row',alignItems:'center',gap:4,paddingHorizontal:8,paddingVertical:3,borderRadius:10},
  sDot:{width:6,height:6,borderRadius:3},
  sPillT:{fontSize:10,fontWeight:'700'},
  cText:{fontSize:13,color:COLORS.text,lineHeight:19,marginBottom:6},
  tags:{flexDirection:'row',flexWrap:'wrap',gap:5,marginBottom:8},
  tag:{flexDirection:'row',alignItems:'center',gap:3,paddingHorizontal:6,paddingVertical:2,borderRadius:5},
  tagT:{fontSize:10,fontWeight:'700'},
  meta:{flexDirection:'row',flexWrap:'wrap',gap:10,borderTopWidth:1,borderTopColor:'#F0F0F5',paddingTop:8},
  metaI:{flexDirection:'row',alignItems:'center',gap:3},
  metaT:{fontSize:11,color:COLORS.textLight},
  empty:{flex:1,alignItems:'center',justifyContent:'center',paddingHorizontal:40},
  emptyT:{fontSize:16,fontWeight:'700',color:COLORS.text,marginTop:12},
  // Modal
  mOverlay:{flex:1,backgroundColor:'rgba(0,0,0,0.5)',justifyContent:'flex-end'},
  mContent:{backgroundColor:COLORS.white,borderTopLeftRadius:24,borderTopRightRadius:24,maxHeight:'80%'},
  mHeader:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',padding:20,borderBottomWidth:1,borderBottomColor:'#F0F0F5'},
  mTitle:{fontSize:18,fontWeight:'700',color:COLORS.text},
  mBody:{padding:20},
  fLabel:{fontSize:13,fontWeight:'600',color:COLORS.textSecondary,marginBottom:8,marginTop:4},
  fChips:{flexDirection:'row',flexWrap:'wrap',gap:7,marginBottom:16},
  chip:{flexDirection:'row',alignItems:'center',gap:4,paddingHorizontal:14,paddingVertical:9,borderRadius:9,backgroundColor:'#F4F6FA',borderWidth:1.5,borderColor:'#E0E3EA'},
  chipA:{backgroundColor:AB,borderColor:AB},
  chipT:{fontSize:12,fontWeight:'600',color:COLORS.text},
  chipTA:{color:COLORS.white},
  wGrid:{flexDirection:'row',flexWrap:'wrap',gap:7,marginBottom:16},
  wChip:{width:48,height:40,borderRadius:9,backgroundColor:'#F4F6FA',borderWidth:1.5,borderColor:'#E0E3EA',alignItems:'center',justifyContent:'center'},
  wChipA:{backgroundColor:AB,borderColor:AB},
  wChipT:{fontSize:13,fontWeight:'700',color:COLORS.text},
  wChipTA:{color:COLORS.white},
  mFooter:{flexDirection:'row',padding:20,gap:12,borderTopWidth:1,borderTopColor:'#F0F0F5'},
  clearBtn:{flex:1,paddingVertical:13,borderRadius:12,borderWidth:1.5,borderColor:'#D0D5E0',alignItems:'center'},
  clearBtnT:{fontSize:14,fontWeight:'600',color:COLORS.textSecondary},
  applyBtn:{flex:2,paddingVertical:13,borderRadius:12,backgroundColor:AB,alignItems:'center'},
  applyBtnT:{fontSize:14,fontWeight:'700',color:COLORS.white},
});
