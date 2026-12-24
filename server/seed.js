import bcrypt from "bcrypt";
import { pool } from "./db.js";

const { rows } = await pool.query(
  `INSERT INTO users(name,email,password_hash) VALUES ('Maya Patel','maya@example.test',$1)
   ON CONFLICT(email) DO NOTHING RETURNING id`,
  [await bcrypt.hash("SweetyDemo42!", 12)],
);
if (rows.length) {
  await pool.query(
    `
    INSERT INTO readings(user_id,day,slot,value)
    SELECT $1,current_date - days,slot,
      (ARRAY[94,132,118,125])[slot+1] + round(11*sin(days*1.7)+6*sin(days*3.4))::int
    FROM generate_series(0,61) days CROSS JOIN generate_series(0,3) slot
    WHERE days > 0 OR slot < 3`,
    [rows[0].id],
  );
  console.log("Created demo account with sample readings");
} else console.log("Demo email already exists. Existing data left unchanged.");
