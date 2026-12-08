// Uygulama genelinde kullanılan küçük arayüz bileşenleri.
import { useMemo, useState } from 'react';
import {
  View, Text, TextInput, Pressable, StyleSheet, Modal, FlatList, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius } from '../theme';
import { STATUS_COLOR } from '../constants';
import { matches } from '../utils/format';

const TONES = {
  green: [colors.primaryLight, colors.primaryDeep],
  blue: [colors.blueBg, colors.blue],
  amber: [colors.amberBg, colors.amber],
  red: [colors.redBg, colors.red],
  purple: [colors.purpleBg, colors.purple],
  gray: ['#eef1ef', colors.text2],
};

export function Card({ children, style, onPress }) {
  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [s.card, style, pressed && { opacity: 0.85 }]}>
        {children}
      </Pressable>
    );
  }
  return <View style={[s.card, style]}>{children}</View>;
}

export function Button({ title, onPress, variant = 'primary', icon, loading, disabled, style, small }) {
  const v = {
    primary: { bg: colors.primary, fg: '#fff' },
    light: { bg: '#fff', fg: colors.text2, border: colors.border },
    danger: { bg: colors.redBg, fg: colors.red },
    ai: { bg: colors.purple, fg: '#fff' },
  }[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        s.btn, small && s.btnSmall,
        { backgroundColor: v.bg, borderColor: v.border || v.bg },
        (disabled || loading) && { opacity: 0.55 }, pressed && { opacity: 0.8 }, style,
      ]}
    >
      {loading ? <ActivityIndicator color={v.fg} size="small" /> : icon && <Ionicons name={icon} size={small ? 16 : 18} color={v.fg} />}
      <Text style={[s.btnText, small && { fontSize: 13 }, { color: v.fg }]}>{title}</Text>
    </Pressable>
  );
}

export function Field({ label, required, error, hint, style, multiline, ...props }) {
  return (
    <View style={[s.field, style]}>
      {label && <Text style={s.label}>{label}{required && <Text style={{ color: colors.red }}> *</Text>}</Text>}
      <TextInput
        placeholderTextColor={colors.muted}
        style={[s.input, multiline && s.textarea, error && s.inputError]}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        {...props}
      />
      {error ? <Text style={s.error}>{error}</Text> : hint ? <Text style={s.hint}>{hint}</Text> : null}
    </View>
  );
}

/** Küçük seçenek listeleri için yan yana "çip" seçimi */
export function ChipSelect({ label, options, value, onChange, required, error }) {
  return (
    <View style={s.field}>
      {label && <Text style={s.label}>{label}{required && <Text style={{ color: colors.red }}> *</Text>}</Text>}
      <View style={s.chips}>
        {options.map((o) => {
          const active = o === value;
          return (
            <Pressable key={o} onPress={() => onChange(o)} style={[s.chip, active && s.chipActive]}>
              <Text style={[s.chipText, active && s.chipTextActive]}>{o}</Text>
            </Pressable>
          );
        })}
      </View>
      {error && <Text style={s.error}>{error}</Text>}
    </View>
  );
}

/** Alttan açılan, aranabilir seçim listesi */
export function OptionSheet({ visible, title, options, onSelect, onClose, searchable = true }) {
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState('');
  const list = useMemo(() => options.filter((o) => matches(q, o.label, o.sub)), [options, q]);
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={s.backdrop} onPress={onClose} />
      <View style={[s.sheet, { paddingBottom: insets.bottom + 12 }]}>
        <View style={s.sheetHead}>
          <Text style={s.sheetTitle}>{title}</Text>
          <Pressable onPress={onClose} hitSlop={10}><Ionicons name="close" size={24} color={colors.text2} /></Pressable>
        </View>
        {searchable && options.length > 6 && (
          <SearchBar value={q} onChangeText={setQ} placeholder="Ara..." style={{ marginHorizontal: 16 }} />
        )}
        <FlatList
          data={list}
          keyExtractor={(o) => String(o.value)}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={<Empty text="Sonuç bulunamadı." />}
          renderItem={({ item }) => (
            <Pressable style={({ pressed }) => [s.option, pressed && { backgroundColor: colors.primaryBg }]}
              onPress={() => { setQ(''); onSelect(item.value); }}>
              <Text style={s.optionText}>{item.label}</Text>
              {item.sub ? <Text style={s.optionSub}>{item.sub}</Text> : null}
            </Pressable>
          )}
        />
      </View>
    </Modal>
  );
}

/** Uzun listeler için seçim alanı (tıklayınca OptionSheet açılır) */
export function PickerField({ label, required, error, value, options, onChange, placeholder = 'Seçiniz...', disabled }) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => String(o.value) === String(value));
  return (
    <View style={s.field}>
      {label && <Text style={s.label}>{label}{required && <Text style={{ color: colors.red }}> *</Text>}</Text>}
      <Pressable disabled={disabled} onPress={() => setOpen(true)}
        style={[s.input, s.picker, error && s.inputError, disabled && { backgroundColor: colors.bg }]}>
        <Text style={{ color: selected ? colors.text : colors.muted, flex: 1 }} numberOfLines={1}>
          {selected ? selected.label : placeholder}
        </Text>
        {!disabled && <Ionicons name="chevron-down" size={18} color={colors.muted} />}
      </Pressable>
      {error && <Text style={s.error}>{error}</Text>}
      <OptionSheet visible={open} title={label || 'Seçiniz'} options={options}
        onSelect={(v) => { onChange(v); setOpen(false); }} onClose={() => setOpen(false)} />
    </View>
  );
}

export function SearchBar({ style, ...props }) {
  return (
    <View style={[s.search, style]}>
      <Ionicons name="search" size={18} color={colors.muted} />
      <TextInput style={s.searchInput} placeholderTextColor={colors.muted} {...props} />
    </View>
  );
}

export function Badge({ text, tone }) {
  const [bg, fg] = TONES[tone || STATUS_COLOR[text] || 'gray'];
  return <View style={[s.badge, { backgroundColor: bg }]}><Text style={[s.badgeText, { color: fg }]}>{text}</Text></View>;
}

/** Aşı rozetini (gecikmiş / yaklaşan / takipte) gösterir */
export function DueBadge({ v, due }) {
  if (v.status !== 'Uygulandı') return <Badge text={v.status} tone="gray" />;
  if (!v.next_date) return <Badge text="Uygulandı" tone="green" />;
  if (due.state === 'overdue') return <Badge text={`${-due.days} gün gecikti`} tone="red" />;
  if (due.state === 'upcoming') return <Badge text={due.days === 0 ? 'Bugün' : `${due.days} gün kaldı`} tone="amber" />;
  return <Badge text="Takipte" tone="green" />;
}

export function Empty({ text = 'Kayıt bulunamadı.', icon = 'file-tray-outline' }) {
  return (
    <View style={s.empty}>
      <Ionicons name={icon} size={36} color={colors.primaryLight} />
      <Text style={s.emptyText}>{text}</Text>
    </View>
  );
}

export function SectionHeader({ title, actionLabel, onAction, icon }) {
  return (
    <View style={s.section}>
      <Text style={s.sectionTitle}>{title}</Text>
      {onAction && (
        <Pressable onPress={onAction} hitSlop={8} style={s.sectionAction}>
          {icon && <Ionicons name={icon} size={16} color={colors.primary} />}
          <Text style={s.sectionActionText}>{actionLabel}</Text>
        </Pressable>
      )}
    </View>
  );
}

export function Fab({ onPress, icon = 'add' }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.fab, pressed && { transform: [{ scale: 0.95 }] }]}
      accessibilityLabel="Yeni kayıt ekle">
      <Ionicons name={icon} size={28} color="#fff" />
    </Pressable>
  );
}

export function IconButton({ name, onPress, color = colors.text2, label }) {
  return (
    <Pressable onPress={onPress} hitSlop={8} accessibilityLabel={label}
      style={({ pressed }) => [s.iconBtn, pressed && { backgroundColor: colors.primaryBg }]}>
      <Ionicons name={name} size={19} color={color} />
    </Pressable>
  );
}

/** Yapay zekâ yanıt kutusu */
export function AIBox({ title = 'Yapay Zekâ', text, loading, error }) {
  if (!text && !loading && !error) return null;
  return (
    <View style={s.aiBox}>
      <View style={s.aiHead}>
        <Ionicons name="sparkles" size={16} color={colors.purple} />
        <Text style={s.aiTitle}>{title}</Text>
      </View>
      {loading && <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <ActivityIndicator color={colors.purple} /><Text style={{ color: colors.text2 }}>Düşünüyor...</Text></View>}
      {error ? <Text style={{ color: colors.red }}>{error}</Text> : null}
      {text && !loading ? <Text style={s.aiText} selectable>{text}</Text> : null}
      {text && !loading ? <Text style={s.aiNote}>Bu içerik yapay zekâ tarafından üretilmiştir; kesin teşhis yerine geçmez.</Text> : null}
    </View>
  );
}

export const s = StyleSheet.create({
  card: {
    backgroundColor: colors.card, borderRadius: radius, padding: 16, borderWidth: 1, borderColor: colors.border,
    shadowColor: '#10281c', shadowOpacity: 0.05, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 1,
  },
  btn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 13,
    paddingHorizontal: 18, borderRadius: 11, borderWidth: 1,
  },
  btnSmall: { paddingVertical: 8, paddingHorizontal: 12 },
  btnText: { fontWeight: '700', fontSize: 15 },
  field: { marginBottom: 14 },
  label: { fontSize: 13, fontWeight: '600', color: colors.text2, marginBottom: 6 },
  input: {
    backgroundColor: '#fff', borderWidth: 1, borderColor: '#d4dad7', borderRadius: 10, paddingHorizontal: 12,
    paddingVertical: 11, fontSize: 15, color: colors.text,
  },
  textarea: { minHeight: 80 },
  inputError: { borderColor: colors.red },
  picker: { flexDirection: 'row', alignItems: 'center' },
  error: { color: colors.red, fontSize: 12.5, marginTop: 4 },
  hint: { color: colors.muted, fontSize: 12, marginTop: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 13, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: '#d4dad7', backgroundColor: '#fff' },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.text2, fontWeight: '600', fontSize: 13 },
  chipTextActive: { color: '#fff' },
  backdrop: { flex: 1, backgroundColor: 'rgba(15,30,22,0.45)' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '75%' },
  sheetHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 },
  sheetTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  option: { paddingVertical: 13, paddingHorizontal: 18, borderBottomWidth: 1, borderBottomColor: colors.border },
  optionText: { fontSize: 15, color: colors.text, fontWeight: '500' },
  optionSub: { fontSize: 12.5, color: colors.muted, marginTop: 2 },
  search: {
    flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border,
    borderRadius: 12, paddingHorizontal: 12, marginBottom: 12,
  },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: 15, color: colors.text },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, alignSelf: 'flex-start' },
  badgeText: { fontSize: 12, fontWeight: '700' },
  empty: { alignItems: 'center', padding: 28, gap: 8 },
  emptyText: { color: colors.muted, textAlign: 'center' },
  section: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 18, marginBottom: 10 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  sectionAction: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  sectionActionText: { color: colors.primary, fontWeight: '700', fontSize: 14 },
  fab: {
    position: 'absolute', right: 20, bottom: 20, width: 58, height: 58, borderRadius: 29, backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center', elevation: 5, shadowColor: '#000', shadowOpacity: 0.2,
    shadowRadius: 8, shadowOffset: { width: 0, height: 4 },
  },
  iconBtn: { padding: 7, borderRadius: 8 },
  aiBox: { backgroundColor: '#faf8ff', borderWidth: 1, borderColor: '#ddd6fe', borderRadius: radius, padding: 14, marginTop: 12 },
  aiHead: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  aiTitle: { fontWeight: '700', color: colors.purple },
  aiText: { color: colors.text, fontSize: 14.5, lineHeight: 21 },
  aiNote: { color: colors.muted, fontSize: 11.5, marginTop: 10, fontStyle: 'italic' },
});
