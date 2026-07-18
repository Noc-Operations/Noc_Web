import bcrypt from 'bcryptjs';
import { pool } from '../config/database';
import { seedFailuresWeek22 } from './seedFailuresWeek22';

const seedUsers = async () => {
  try {
    // Check if users already exist
    const existingUsers = await pool.query('SELECT COUNT(*) as count FROM users');
    if (existingUsers.rows[0].count > 0) {
      console.log('âœ… Users already seeded, skipping...');
      return;
    }

    const users = [
      { username: 'admin', password: 'admin123', role: 'admin' },
      { username: 'manager', password: 'manager123', role: 'manager' },
      { username: 'viewer', password: 'viewer123', role: 'viewer' },
    ];

    for (const user of users) {
      const passwordHash = await bcrypt.hash(user.password, 10);
      await pool.query(
        `INSERT INTO users (username, password_hash, role) VALUES ($1, $2, $3)`,
        [user.username, passwordHash, user.role]
      );
      console.log(`  âœ“ Created user: ${user.username} (${user.role})`);
    }

    console.log('âœ… Users seeded successfully');
  } catch (error) {
    console.error('Seed users error:', error);
    throw error;
  }
};

const seedFailures = async () => {
  try {
    await seedFailuresWeek22();
    console.log('✅ Failures seeded successfully (Week 22 format)');
  } catch (error) {
    console.error('Seed failures error:', error);
    throw error;
  }
};


const seedSites = async () => {
  try {
    // Check if sites already exist
    const existingSites = await pool.query('SELECT COUNT(*) as count FROM sites');
    if (existingSites.rows[0].count > 0) {
      console.log('âœ… Sites already seeded, skipping...');
      return;
    }

    const sites = [
      {
        physical_id: "12071",
        site_id: "12071_NE_LNM11226",
        site_name: "12071_NE_LNM11226-Mlolongo_North_OUTCV_MGF_NBIOT",
        power_sources: "KPLC/DG",
        technologies: "TERMINAL",
        cvl_region: "ATHIRIVER",
        technician1: "Kennedy Muteti - 0729207877",
        technician2: "Elijah Gatua - 0799353636",
        supervisor: "Luckbar Moenga - 0726675568",
        latitude: -1.38853,
        longitude: 36.942,
        classification: "Normal",
        region: "Nairobi Metropolitan",
        msp: "Corevantage",
        sfc_fe: "Livingstone Njora",
        sfc_fe_phone: "721330243",
        handover_date: "2026-03-04",
        remarks: ""
      },
      {
        physical_id: "12073",
        site_id: "12073_NE_LNM11227",
        site_name: "12073_NE_LNM11227-Katani_OUTCV_SSM_HUB_NBIOT",
        power_sources: "KPLC/DG",
        technologies: "HUB/OLT",
        cvl_region: "ATHIRIVER",
        technician1: "Kennedy Muteti - 0729207877",
        technician2: "Elijah Gatua - 0799353636",
        supervisor: "Luckbar Moenga - 0726675568",
        latitude: -1.34372,
        longitude: 36.9828,
        classification: "Normal",
        region: "Nairobi Metropolitan",
        msp: "Corevantage",
        sfc_fe: "Livingstone Njora",
        sfc_fe_phone: "721330243",
        handover_date: "2026-03-05",
        remarks: ""
      },
      {
        physical_id: "12080",
        site_id: "12080_NE_LNM11447",
        site_name: "12080_NE_LNM11447-Kitengela_Nomad_Hotel_NBIOT_OUTCV_MRT",
        power_sources: "KPLC/DG",
        technologies: "TERMINAL",
        cvl_region: "ATHIRIVER",
        technician1: "Kennedy Muteti - 0729207877",
        technician2: "Elijah Gatua - 0799353636",
        supervisor: "Luckbar Moenga - 0726675568",
        latitude: -1.47814,
        longitude: 36.9584,
        classification: "Normal",
        region: "Nairobi Metropolitan",
        msp: "Corevantage",
        sfc_fe: "Patrick Boge",
        sfc_fe_phone: "722210096",
        handover_date: "2026-02-28",
        remarks: ""
      },
      {
        physical_id: "12084",
        site_id: "12084_NE_LNM11233",
        site_name: "12084_NE_LNM11233-Athi_River_Transview_NBIOT_OUTCV_MGF",
        power_sources: "KPLC/DG",
        technologies: "OLT",
        cvl_region: "ATHIRIVER",
        technician1: "Kennedy Muteti - 0729207877",
        technician2: "Elijah Gatua - 0799353636",
        supervisor: "Isack Kariuki - 0727245144",
        latitude: -1.43844,
        longitude: 36.9717,
        classification: "Normal",
        region: "Coast",
        msp: "Corevantage",
        sfc_fe: "Simon Kilonzo",
        sfc_fe_phone: "721867894",
        handover_date: "2026-01-17",
        remarks: ""
      },
      {
        physical_id: "12086",
        site_id: "12086_NE_LNM11235",
        site_name: "12086_NE_LNM11235-Kitengela_Town_NBIOT_OUTCV_HUB_MGF",
        power_sources: "KPLC/DG",
        technologies: "HUB/OLT/WMX",
        cvl_region: "ATHIRIVER",
        technician1: "Kennedy Muteti - 0729207877",
        technician2: "Elijah Gatua - 0799353636",
        supervisor: "Luckbar Moenga - 0726675568",
        latitude: -1.47454,
        longitude: 36.9597,
        classification: "Normal",
        region: "Nairobi Metropolitan",
        msp: "Corevantage",
        sfc_fe: "Patrick Boge",
        sfc_fe_phone: "722210096",
        handover_date: "2026-02-28",
        remarks: ""
      },
      {
        physical_id: "12087",
        site_id: "12087_NE_LNM11236",
        site_name: "12087_NE_LNM11236-Athi_River_Ngei_II_NBIOT_OUTCV_HUB_MGF",
        power_sources: "KPLC/DG",
        technologies: "HUB",
        cvl_region: "ATHIRIVER",
        technician1: "Kennedy Muteti - 0729207877",
        technician2: "Elijah Gatua - 0799353636",
        supervisor: "Isack Kariuki - 0727245144",
        latitude: -1.46371,
        longitude: 36.9783,
        classification: "Normal",
        region: "Coast",
        msp: "Corevantage",
        sfc_fe: "Simon Kilonzo",
        sfc_fe_phone: "721867894",
        handover_date: "2026-01-17",
        remarks: ""
      },
      {
        physical_id: "12206",
        site_id: "12206_NE_LNM11254",
        site_name: "12206_NE_LNM11254-Kapa_Oil_Refinery_MSA_Road_NBIoT_OUTCV_MGF",
        power_sources: "KPLC/DG",
        technologies: "TERMINAL",
        cvl_region: "ATHIRIVER",
        technician1: "Kennedy Muteti - 0729207877",
        technician2: "Elijah Gatua - 0799353636",
        supervisor: "Luckbar Moenga - 0726675568",
        latitude: -1.35705,
        longitude: 36.908,
        classification: "Normal",
        region: "Nairobi Metropolitan",
        msp: "Corevantage",
        sfc_fe: "Livingstone Njora",
        sfc_fe_phone: "721330243",
        handover_date: "2026-03-06",
        remarks: ""
      },
      {
        physical_id: "12214",
        site_id: "12214_NE_NM3259",
        site_name: "12214_NE_NM3259-Mlolongo_OUTCV_HUB_MGF",
        power_sources: "KPLC/DG",
        technologies: "HUB/OLT/WMX",
        cvl_region: "ATHIRIVER",
        technician1: "Kennedy Muteti - 0729207877",
        technician2: "Elijah Gatua - 0799353636",
        supervisor: "Luckbar Moenga - 0726675568",
        latitude: -1.384,
        longitude: 36.9339,
        classification: "Normal",
        region: "Nairobi Metropolitan",
        msp: "Corevantage",
        sfc_fe: "Livingstone Njora",
        sfc_fe_phone: "721330243",
        handover_date: "2026-03-03",
        remarks: ""
      },
      {
        physical_id: "12278",
        site_id: "12278_NE_LNM11285",
        site_name: "12278_NE_LNM11285-Mlolongo_Impala_OUTCV_SPS_MRT",
        power_sources: "KPLC/DG",
        technologies: "TERMINAL",
        cvl_region: "ATHIRIVER",
        technician1: "Kennedy Muteti - 0729207877",
        technician2: "Elijah Gatua - 0799353636",
        supervisor: "Luckbar Moenga - 0726675568",
        latitude: -1.39583,
        longitude: 36.9419,
        classification: "Normal",
        region: "Nairobi Metropolitan",
        msp: "Corevantage",
        sfc_fe: "Livingstone Njora",
        sfc_fe_phone: "721330243",
        handover_date: "2026-03-04",
        remarks: ""
      },
      {
        physical_id: "12354",
        site_id: "12354_NE_LNM11313",
        site_name: "12354_NE_LNM11313-Kitengela_Prison_NBIOT_OUTCV_MGF",
        power_sources: "KPLC/Solar/DG",
        technologies: "TERMINAL",
        cvl_region: "ATHIRIVER",
        technician1: "Kennedy Muteti - 0729207877",
        technician2: "Elijah Gatua - 0799353636",
        supervisor: "Luckbar Moenga - 0726675568",
        latitude: -1.47121,
        longitude: 36.9469,
        classification: "Normal",
        region: "Nairobi Metropolitan",
        msp: "Corevantage",
        sfc_fe: "Patrick Boge",
        sfc_fe_phone: "722210096",
        handover_date: "2026-03-05",
        remarks: ""
      },
      {
        physical_id: "12391",
        site_id: "12391_NE_LNM11358",
        site_name: "12391_NE_LNM11358-Athi_River_Mavoko_OUTCV_MGF_NBIOT",
        power_sources: "KPLC/DG",
        technologies: "TERMINAL",
        cvl_region: "ATHIRIVER",
        technician1: "Kennedy Muteti - 0729207877",
        technician2: "Elijah Gatua - 0799353636",
        supervisor: "Isack Kariuki - 0727245144",
        latitude: -1.46198,
        longitude: 36.9845,
        classification: "Normal",
        region: "Coast",
        msp: "Corevantage",
        sfc_fe: "Simon Kilonzo",
        sfc_fe_phone: "721867894",
        handover_date: "2026-01-16",
        remarks: ""
      },
      {
        physical_id: "12430",
        site_id: "12430_NE_LNM11418",
        site_name: "12430_NE_LNM11418-Athi_River_Acacia_NBIOT_OUTCV_MGF",
        power_sources: "KPLC/Solar/DG",
        technologies: "TERMINAL",
        cvl_region: "ATHIRIVER",
        technician1: "Kennedy Muteti - 0729207877",
        technician2: "Elijah Gatua - 0799353636",
        supervisor: "Isack Kariuki - 0727245144",
        latitude: -1.45528,
        longitude: 36.971,
        classification: "Normal",
        region: "Coast",
        msp: "Corevantage",
        sfc_fe: "Simon Kilonzo",
        sfc_fe_phone: "721867894",
        handover_date: "2026-01-17",
        remarks: ""
      },
      {
        physical_id: "13830",
        site_id: "13830_NE_LNM11357",
        site_name: "13830_NE_LNM11357-EATON_Lukenya_NBIoT_HUB_OUTCV_MGF",
        power_sources: "KPLC/DG",
        technologies: "HUB",
        cvl_region: "ATHIRIVER",
        technician1: "Kennedy Muteti - 0729207877",
        technician2: "Elijah Gatua - 0799353636",
        supervisor: "Isack Kariuki - 0727245144",
        latitude: -1.44455,
        longitude: 37.0461,
        classification: "Normal",
        region: "Coast",
        msp: "Corevantage",
        sfc_fe: "Simon Kilonzo",
        sfc_fe_phone: "721867894",
        handover_date: "2026-01-17",
        remarks: ""
      },
      {
        physical_id: "14151",
        site_id: "14151_NE_EL1171",
        site_name: "14151_NE_EL1171-KITISE_OUTCV_MGF",
        power_sources: "KPLC/DG",
        technologies: "TERMINAL",
        cvl_region: "ATHIRIVER",
        technician1: "Kennedy Muteti - 0729207877",
        technician2: "Elijah Gatua - 0799353636",
        supervisor: "Luckbar Moenga - 0726675568",
        latitude: -1.38853,
        longitude: 36.942,
        classification: "Normal",
        region: "Coast",
        msp: "Corevantage",
        sfc_fe: "Livingstone Njora",
        sfc_fe_phone: "721330243",
        handover_date: "2026-03-04",
        remarks: ""
      },
      {
        physical_id: "14755",
        site_id: "14755_NE_EL1350",
        site_name: "14755_NE_EL1350-MAIANI_OUTCV_MGF",
        power_sources: "KPLC/DG",
        technologies: "TERMINAL",
        cvl_region: "ATHIRIVER",
        technician1: "Kennedy Muteti - 0729207877",
        technician2: "Elijah Gatua - 0799353636",
        supervisor: "Luckbar Moenga - 0726675568",
        latitude: -1.38853,
        longitude: 36.942,
        classification: "Normal",
        region: "Coast",
        msp: "Corevantage",
        sfc_fe: "Livingstone Njora",
        sfc_fe_phone: "721330243",
        handover_date: "2026-03-04",
        remarks: ""
      },
      {
        physical_id: "15190",
        site_id: "15190_NE_EL1204",
        site_name: "15190_NE_EL1204-KANYANGI_OUTCV_MGF",
        power_sources: "KPLC/DG",
        technologies: "TERMINAL",
        cvl_region: "ATHIRIVER",
        technician1: "Kennedy Muteti - 0729207877",
        technician2: "Elijah Gatua - 0799353636",
        supervisor: "Luckbar Moenga - 0726675568",
        latitude: -1.38853,
        longitude: 36.942,
        classification: "Normal",
        region: "Coast",
        msp: "Corevantage",
        sfc_fe: "Livingstone Njora",
        sfc_fe_phone: "721330243",
        handover_date: "2026-03-04",
        remarks: ""
      },
      {
        physical_id: "16678",
        site_id: "16678_NE_LEC60989",
        site_name: "16678_NE_LEC60989-Kwa_Kathule_Market_OUTCV_MGF",
        power_sources: "KPLC/DG",
        technologies: "TERMINAL",
        cvl_region: "ATHIRIVER",
        technician1: "Kennedy Muteti - 0729207877",
        technician2: "Elijah Gatua - 0799353636",
        supervisor: "Luckbar Moenga - 0726675568",
        latitude: -1.38853,
        longitude: 36.942,
        classification: "Normal",
        region: "Coast",
        msp: "Corevantage",
        sfc_fe: "Livingstone Njora",
        sfc_fe_phone: "721330243",
        handover_date: "2026-03-04",
        remarks: ""
      },
      {
        physical_id: "16753",
        site_id: "16753_NE_LEC30752",
        site_name: "16753_NE_LEC30752-PAKASE_OUTCV_RMT_MGF",
        power_sources: "KPLC/Solar/DG",
        technologies: "TERMINAL",
        cvl_region: "ATHIRIVER",
        technician1: "Kennedy Muteti - 0729207877",
        technician2: "Elijah Gatua - 0799353636",
        supervisor: "Luckbar Moenga - 0726675568",
        latitude: -1.38853,
        longitude: 36.942,
        classification: "Normal",
        region: "Nairobi Metropolitan",
        msp: "Corevantage",
        sfc_fe: "Livingstone Njora",
        sfc_fe_phone: "721330243",
        handover_date: "2026-03-04",
        remarks: ""
      },
      {
        physical_id: "17644",
        site_id: "17644_NE_EL1754",
        site_name: "17644_NE_EL1754-Nguuni_OUTCV_MGF",
        power_sources: "KPLC/DG",
        technologies: "TERMINAL",
        cvl_region: "ATHIRIVER",
        technician1: "Kennedy Muteti - 0729207877",
        technician2: "Elijah Gatua - 0799353636",
        supervisor: "Luckbar Moenga - 0726675568",
        latitude: -1.38853,
        longitude: 36.942,
        classification: "Normal",
        region: "Coast",
        msp: "Corevantage",
        sfc_fe: "Livingstone Njora",
        sfc_fe_phone: "721330243",
        handover_date: "2026-03-04",
        remarks: ""
      }
    ];

    for (const site of sites) {
      try {
        await pool.query(
          `INSERT INTO sites (
            physical_id, site_id, site_name, power_sources, technologies,
            cvl_region, technician1, technician2, supervisor, latitude,
            longitude, classification, region, msp, sfc_fe, sfc_fe_phone,
            handover_date, remarks
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)`,
          [
            site.physical_id, site.site_id, site.site_name, site.power_sources,
            site.technologies, site.cvl_region, site.technician1, site.technician2,
            site.supervisor, site.latitude, site.longitude, site.classification,
            site.region, site.msp, site.sfc_fe, site.sfc_fe_phone,
            site.handover_date, site.remarks
          ]
        );
      } catch (err: any) {
        if (!err.message?.includes('UNIQUE constraint')) {
          console.error(`  âœ— Error inserting site ${site.physical_id}:`, err.message);
        }
      }
    }
    console.log(`  âœ“ Inserted ${sites.length} site records`);
    console.log('âœ… Sites seeded successfully');
  } catch (error) {
    console.error('Seed sites error:', error);
    throw error;
  }
};

const seed = async () => {
  try {
    console.log('ðŸŒ± Starting database seed...\n');
    
    await seedUsers();
    console.log('');
    await seedFailures();
    console.log('');
    await seedSites();
    
    console.log('\nâœ… Database seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('\nâŒ Database seeding failed:', error);
    process.exit(1);
  }
};

seed();
