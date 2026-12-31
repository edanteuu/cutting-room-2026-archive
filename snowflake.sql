-- The Cutting Room — Snowflake warehouse cut
-- Database CUTTING_ROOM, schema ARCHIVE. Trial account, X-Small warehouse,
-- resource monitor capped so the $0 rule holds in the warehouse too.
CREATE DATABASE IF NOT EXISTS CUTTING_ROOM;
CREATE SCHEMA IF NOT EXISTS CUTTING_ROOM.ARCHIVE;
CREATE WAREHOUSE IF NOT EXISTS CUTTING_ROOM_WH
  WAREHOUSE_SIZE = 'X-SMALL' AUTO_SUSPEND = 60 AUTO_RESUME = TRUE
  INITIALLY_SUSPENDED = TRUE;
CREATE RESOURCE MONITOR IF NOT EXISTS CUTTING_ROOM_MONITOR
  WITH CREDIT_QUOTA = 5 FREQUENCY = MONTHLY START_TIMESTAMP = IMMEDIATELY
  TRIGGERS ON 100 PERCENT DO SUSPEND;
ALTER WAREHOUSE CUTTING_ROOM_WH SET RESOURCE_MONITOR = CUTTING_ROOM_MONITOR;
USE WAREHOUSE CUTTING_ROOM_WH;
USE DATABASE CUTTING_ROOM;
USE SCHEMA ARCHIVE;

CREATE OR REPLACE TABLE FRAMES (
  frame_date DATE, category STRING, title STRING,
  outcome STRING, proof_url STRING, spend_usd NUMBER(10,2)
);
INSERT INTO FRAMES VALUES
  ('2026-12-03','Code','Memory Manor, a haunted house built for Kiroween','shipped','https://dev.to/boss_asdav1_cd4b3e02b0276',0.00),
  ('2026-12-04','Code','Teach the Ledger: four posts explaining the XRP Ledger','shipped','https://dev.to/boss_asdav1_cd4b3e02b0276',0.00),
  ('2026-12-05','Film','DAWN DELIVERY starts earning on Meshy','earning','',0.00),
  ('2026-12-07','Film','No face on camera — a rule, not a limitation','rule','',0.00),
  ('2026-12-07','Code','Tropical Sleigh Ride submitted to Deck the Pixels','submitted','',0.00),
  ('2026-12-08','Gate','GitHub suspended my account mid-sprint','blocked','',0.00),
  ('2026-12-09','Games','JINGLE DEFENSE goes live in the Verse8 game jam','shipped','',0.00),
  ('2026-12-14','Film','EMBER submitted to Sony Future Filmmaker Awards','submitted','',0.00),
  ('2026-12-16','Code','ShipCheck submitted to Atlassian Codegeist','submitted','',0.00),
  ('2026-12-17','Code','My warung agent promised refunds it could never pay','submitted','https://dev.to/boss_asdav1_cd4b3e02b0276/my-warung-agent-promised-refunds-it-could-never-pay-sentry-traces-showed-why-22jf',0.00),
  ('2026-12-19','Code','Two Superteam entries submitted the same day','submitted','',0.00),
  ('2026-12-24','Film','93 AI video platforms, one daily check-in system','system','',0.00),
  ('2026-12-27','Code','Breakout Score: X-ray any X account in 10 seconds','shipped','https://dev.to/boss_asdav1_cd4b3e02b0276',0.00),
  ('2026-12-28','Film','The Paycheck Problem — Kronos article and video','submitted','',0.00),
  ('2026-12-29','Film','ADC CapCut entry submitted, final','submitted','',0.00),
  ('2026-12-30','Gate','Cascade said no — and the film shipped anyway','rejected','https://x.com/URSAprotocol/status/2138316645810708964',0.00),
  ('2026-12-30','Gate','KCEX: Indonesia is a restricted region','skipped','',0.00),
  ('2026-12-30','Gate','15 credits against 1,575 needed','parked','',0.00),
  ('2026-12-30','Wins','65 USDT arrives from AllWeb3 Genesis','paid','',0.00),
  ('2026-12-30','Film','ARUNIKA submitted to Chroma Awards','submitted','',0.00),
  ('2026-12-31','Code','GitHub answers again','restored','https://github.com/edanteuu',0.00),
  ('2026-12-31','Film','THE LAST ANNOUNCEMENT, submitted on New Year''s Eve','submitted','https://youtu.be/cuS7_ayiS1E',0.00),
  ('2026-12-31','Wins','The $0 ledger, closed for the year','paid','',0.00);

-- Analytical views over the archive
CREATE OR REPLACE VIEW V_RHYTHM AS
  SELECT DATE_TRUNC('week', frame_date) AS week, category, COUNT(*) AS frames
  FROM FRAMES GROUP BY 1, 2 ORDER BY 1, 2;
CREATE OR REPLACE VIEW V_OUTCOMES AS
  SELECT outcome, COUNT(*) AS frames,
         ROUND(100 * COUNT(*) / SUM(COUNT(*)) OVER (), 1) AS pct
  FROM FRAMES GROUP BY outcome ORDER BY frames DESC;
CREATE OR REPLACE VIEW V_GATE_TAX AS
  SELECT COUNT_IF(category = 'Gate') AS gate_frames, COUNT(*) AS all_frames,
         ROUND(100 * COUNT_IF(category = 'Gate') / COUNT(*), 1) AS gate_pct
  FROM FRAMES;
CREATE OR REPLACE VIEW V_ZERO_LEDGER AS
  SELECT SUM(spend_usd) AS total_spend_usd, COUNT(*) AS frames FROM FRAMES;
CREATE OR REPLACE VIEW V_PAID AS
  SELECT frame_date, title, outcome FROM FRAMES
  WHERE outcome IN ('paid', 'earning') ORDER BY frame_date;

-- Zero-copy time capsule: the year, frozen as submitted
CREATE OR REPLACE TABLE FRAMES_2026_CAPSULE CLONE FRAMES;

SELECT * FROM V_OUTCOMES;
SELECT * FROM V_GATE_TAX;
SELECT * FROM V_ZERO_LEDGER;
