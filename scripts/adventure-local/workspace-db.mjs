import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
export const id = (n) => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
export async function workspaceDB() {
  const db = new PGlite();
  await db.exec(`
 create role anon;create role authenticated;create role service_role;
 create table classes(id uuid primary key);
 create table students(id uuid primary key,pin text,coins int);
 create table class_students(student_id uuid,class_id uuid);
 create table profiles(id uuid primary key,display_name text,teacher_credits int);
 create table app_records(id text primary key,data jsonb,updated_at timestamptz);
 create table teacher_credits(teacher_id uuid,amount int,reason text);
 create table class_teachers(teacher_id uuid,class_id uuid);
 create table user_roles(user_id uuid,role text);
 insert into classes values('${id(1)}');
 insert into students values('${id(2)}','6789',100),('${id(5)}','5678',110);
 insert into class_students select id,'${id(1)}' from students;
 insert into user_roles values('${id(3)}','admin');
 insert into profiles values('${id(4)}','Ayman',200);
 insert into app_records values('legacy-teacher','{"type":"teacher","cloud_user_id":"${id(4)}","teacher_credits":200}',now());
 insert into class_teachers values('${id(4)}','${id(1)}');`);
  for (const file of [
    "20270101160000_daily_adventure",
    "20270102120000_assignment_workspace",
    "20270104120000_shop_races",
    "20270105120000_list_assignments",
  ]) {
    const sql = readFileSync("supabase/migrations/" + file + ".sql", "utf8");
    await db.exec(sql);
    await db.exec(sql);
  }
  return {
    db,
    async call(p) {
      return (
        await db.query("select public.adventure_v3($1,$2,$3,$4,$5,$6) as data", [
          p.p_class,
          p.p_role,
          p.p_actor,
          p.p_fingerprint,
          p.p_pin,
          JSON.stringify(p.p_input),
        ])
      ).rows[0].data;
    },
  };
}
