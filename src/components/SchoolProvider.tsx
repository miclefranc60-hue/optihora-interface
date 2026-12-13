import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useOpti } from "@/components/OptiProvider";
import { supabase } from "@/integrations/supabase/client";
import { classSchema, teacherSchema, roomSchema, ensureUniqueName, editTeacherRecords, type SchoolClass, type Teacher, type Room } from "@/lib/school-records";
import { subjects as initialSubjects, type Subject, type Lesson } from "@/lib/data";
import { createSubject, findSubject } from "@/lib/subjects";
import { generateTimetable } from "@/lib/generator";
import { emptyTimetable, updateScheduleLesson, type Schedule } from "@/lib/timetable";
import { defaultSettings, settingsSchema, unavailabilitySchema, teacherUnavailable, dayCourseSlots, type SchoolSettings, type Unavailability } from "@/lib/settings";
import { appearanceSchema, appearanceVariables, defaultAppearance, type Appearance } from "@/lib/appearance";

type SchoolState = {
  classes: SchoolClass[]; teachers: Teacher[]; rooms: Room[];
  addClass: (value: SchoolClass) => void;
  updateClass: (originalName: string, value: SchoolClass) => void;
  generateSchedule: (className: string, name: string, hours: Record<string, number>) => Record<string, number>;
  addTeacher: (value: Teacher) => void;
  updateTeacher: (originalName: string, value: Teacher) => void;
  addRoom: (value: Room) => void;
  schedules: Record<string, Schedule>;
  createSchedule: (className: string, name: string) => void;
  setLesson: (className: string, day: number, slot: number, lesson: Lesson) => void;
  settings: SchoolSettings;
  saveSettings: (value: SchoolSettings) => void;
  constraints: Unavailability[];
  addConstraint: (value: Unavailability) => void;
  removeConstraint: (id: string) => void;
  subjects: Subject[];
  addSubject: (name: string) => Subject;
  subjectById: (id: string) => Subject;
  establishment: Establishment;
  saveEstablishment: (value: Omit<Establishment, "email">) => void;
  saveError: boolean;
  appearance: Appearance;
  saveAppearance: (value: Appearance) => void;
};
const SchoolContext = createContext<SchoolState | null>(null);
export type Establishment = { name: string; type: string; city: string; email: string };
export function SchoolProvider({ children, userId, email }: { children: ReactNode; userId: string; email: string }) {
  const { react } = useOpti();
  const previousSave = useRef("");
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [settings, setSettings] = useState<SchoolSettings>(defaultSettings);
  const [appearance, setAppearance] = useState<Appearance>(defaultAppearance);
  const [subjects, setSubjects] = useState<Subject[]>(initialSubjects);
  const [constraints, setConstraints] = useState<Unavailability[]>([]);
  const [schedules, setSchedules] = useState<Record<string, Schedule>>({});
  const [establishment, setEstablishment] = useState<Establishment>({ name: "", type: "", city: "", email });
  const [loaded, setLoaded] = useState(false);
  const [saveError, setSaveError] = useState(false);
  useEffect(() => {
    let cancelled = false;
    supabase.from("profiles").select("name, type, city, data").eq("id", userId).maybeSingle().then(({ data: row }) => {
      if (cancelled) return;
      if (row) {
        setEstablishment({ name: row.name, type: row.type, city: row.city, email });
        const saved = row.data as { [key: string]: unknown; classes?: unknown; teachers?: unknown; rooms?: unknown; subjects?: unknown; settings?: unknown; constraints?: unknown; schedules?: unknown } | null;
        const savedAppearance = appearanceSchema.safeParse(saved?.["appearance"] ?? {});
        if (savedAppearance.success) setAppearance(savedAppearance.data);
        try {
          if (saved?.classes) setClasses(classSchema.array().parse(saved.classes));
          if (saved?.teachers) setTeachers(teacherSchema.array().parse(saved.teachers));
          if (saved?.rooms) setRooms(roomSchema.array().parse(saved.rooms));
          if (saved?.subjects) setSubjects(saved.subjects as Subject[]);
          if (saved?.settings) setSettings(settingsSchema.parse(saved.settings));
          if (saved?.constraints) setConstraints(unavailabilitySchema.array().parse(saved.constraints));
          if (saved?.schedules) setSchedules(saved.schedules as Record<string, Schedule>);
        } catch { /* données invalides : valeurs par défaut */ }
      }
      setLoaded(true);
    });
    return () => { cancelled = true; };
  }, [userId, email]);
  useEffect(() => {
    if (!loaded) return;
    const root = document.documentElement;
    const variables = appearanceVariables(appearance);
    const previous = Object.keys(variables).map((key) => [key, root.style.getPropertyValue(key)] as const);
    Object.entries(variables).forEach(([key, value]) => root.style.setProperty(key, value));
    return () => previous.forEach(([key, value]) => { if (value) root.style.setProperty(key, value); else root.style.removeProperty(key); });
  }, [appearance, loaded]);
  useEffect(() => {
    if (!loaded) return;
    const snapshot = JSON.stringify({ establishment, classes, teachers, rooms, subjects, settings, constraints, schedules, appearance });
    if (!previousSave.current) { previousSave.current = snapshot; return; }
    if (previousSave.current === snapshot) return;
    const timer = setTimeout(() => {
      const data = JSON.parse(JSON.stringify({ classes, teachers, rooms, subjects, settings, constraints, schedules, appearance }));
      supabase.from("profiles").upsert({ id: userId, name: establishment.name, type: establishment.type, city: establishment.city, data, updated_at: new Date().toISOString() }).then(({ error }) => {
        setSaveError(!!error);
        if (error) react("error", "La sauvegarde a échoué. Vos modifications ne sont pas encore enregistrées.");
        else { previousSave.current = snapshot; react("flying", "Vos modifications sont sauvegardées !"); }
      });
    }, 600);
    return () => clearTimeout(timer);
  }, [loaded, userId, establishment, classes, teachers, rooms, subjects, settings, constraints, schedules, appearance, react]);
  if (!loaded) return <div className="grid min-h-screen place-items-center text-muted-foreground">Chargement de votre établissement…</div>;
  return <SchoolContext.Provider value={{ appearance, saveAppearance: (value) => setAppearance(appearanceSchema.parse(value)), establishment, saveError, saveEstablishment: (value) => setEstablishment((previous) => ({ ...previous, ...value })), classes, teachers, rooms, schedules, settings, constraints, subjects,
    subjectById: (id) => findSubject(subjects, id),
    addSubject: (name) => {
      const subject = createSubject(subjects, name, `custom-${crypto.randomUUID()}`);
      setSubjects((previous) => [...previous, subject]);
      setSettings((previous) => ({ ...previous, includedSubjects: [...previous.includedSubjects, subject.id] }));
      return subject;
    },
    saveSettings: (value) => {
      const parsed = settingsSchema.parse(value);
      if (parsed.includedSubjects.some((id) => !subjects.some((subject) => subject.id === id))) throw new Error("Matière inconnue.");
      setSettings(parsed);
    },
    addConstraint: (value) => {
      const constraint = unavailabilitySchema.parse(value);
      if (!teachers.some((teacher) => teacher.name === constraint.teacher)) throw new Error("Enseignant inconnu.");
      setConstraints((previous) => [...previous, constraint]);
    },
    removeConstraint: (id) => setConstraints((previous) => previous.filter((constraint) => constraint.id !== id)),
    createSchedule: (className, name) => {
      if (!classes.some((item) => item.name === className) || !name.trim()) throw new Error("Choisissez une classe et un nom.");
      setSchedules((previous) => ({ ...previous, [className]: { name: name.trim(), grid: emptyTimetable() } }));
    },
    generateSchedule: (className, name, hours) => {
      if (!classes.some((item) => item.name === className) || !name.trim()) throw new Error("Choisissez une classe et un nom.");
      const { grid, unplaced } = generateTimetable({ className, hours, settings, teachers, rooms, constraints, schedules });
      setSchedules((previous) => ({ ...previous, [className]: { name: name.trim(), grid } }));
      return unplaced;
    },
    updateClass: (originalName, value) => {
      const record = classSchema.parse(value);
      if (!classes.some((item) => item.name === originalName)) throw new Error("Classe inconnue.");
      ensureUniqueName(classes.filter((item) => item.name !== originalName), record.name);
      setClasses((previous) => previous.map((item) => item.name === originalName ? record : item));
      setTeachers((previous) => previous.map((teacher) => {
        const list = teacher.classes.map((name) => name === originalName ? record.name : name);
        return { ...teacher, classes: teacher.name === record.mainTeacher ? [...new Set([...list, record.name])] : list };
      }));
      if (record.name !== originalName) setSchedules((previous) => {
        const { [originalName]: moved, ...rest } = previous;
        return moved ? { ...rest, [record.name]: moved } : rest;
      });
    },
    setLesson: (className, day, slot, lesson) => {
      const start = dayCourseSlots(settings, day)[slot];
      if (!start || day < 0 || day > 4) throw new Error("Créneau invalide.");
      if (lesson && !settings.includedSubjects.includes(lesson.subject)) throw new Error("Cette matière n’est pas incluse.");
      if (lesson && teacherUnavailable(constraints, lesson.teacher, day, start, settings.duration)) throw new Error("Cet enseignant est indisponible sur ce créneau.");
      setSchedules(updateScheduleLesson(schedules, className, day, slot, lesson, settings.allowSimultaneousLessons));
    },
    addClass: (value) => {
      const record = classSchema.parse(value);
      ensureUniqueName(classes, record.name);
      setClasses((previous) => [...previous, record]);
      if (record.mainTeacher) setTeachers((previous) => previous.map((teacher) => teacher.name === record.mainTeacher ? { ...teacher, classes: [...new Set([...teacher.classes, record.name])] } : teacher));
    },
    addTeacher: (value) => {
      const record = teacherSchema.parse(value);
      if (!subjects.some((subject) => subject.id === record.subject)) throw new Error("Matière inconnue.");
      ensureUniqueName(teachers, record.name);
      setTeachers((previous) => [...previous, record]);
    },
    updateTeacher: (originalName, value) => {
      const record = teacherSchema.parse(value);
      if (!subjects.some((subject) => subject.id === record.subject)) throw new Error("Matière inconnue.");
      if (record.classes.some((name) => !classes.some((item) => item.name === name))) throw new Error("Classe inconnue.");
      const updated = editTeacherRecords({ teachers, classes, constraints, schedules }, originalName, record);
      setTeachers(updated.teachers); setClasses(updated.classes); setConstraints(updated.constraints); setSchedules(updated.schedules);
    },
    addRoom: (value) => {
      const record = roomSchema.parse(value);
      ensureUniqueName(rooms, record.name);
      setRooms((previous) => [...previous, record]);
    },
  }}>{children}</SchoolContext.Provider>;
}
export function useSchool() {
  const context = useContext(SchoolContext);
  if (!context) throw new Error("SchoolProvider is required");
  return context;
}