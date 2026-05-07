from models import db, Drug, FamilyMember
import json


def init_db(app):
    with app.app_context():
        db.create_all()

        if FamilyMember.query.first() is not None:
            return

        # 示例家庭成员
        members = [
            FamilyMember(name='张三', age=35, relation='本人',
                         health_tags=json.dumps(['轻度脂肪肝', '对青霉素过敏'], ensure_ascii=False), avatar='👨'),
            FamilyMember(name='张母', age=65, relation='母亲',
                         health_tags=json.dumps(['高血压', '糖尿病', '骨质疏松'], ensure_ascii=False), avatar='👵'),
            FamilyMember(name='张子', age=8, relation='儿子',
                         health_tags=json.dumps(['花粉过敏'], ensure_ascii=False), avatar='👦'),
        ]
        for m in members:
            db.session.add(m)
        db.session.commit()

        # 示例药品
        drugs = [
            Drug(name='阿莫西林胶囊', category='抗生素', specification='0.25g*24粒',
                 dosage='口服，一次0.5g（2粒），一日3次，饭后服用',
                 production_date='2025-01-15', expiry_date='2027-01-15',
                 contraindications=json.dumps(['青霉素过敏者禁用', '传染性单核细胞增多症患者禁用'], ensure_ascii=False),
                 side_effects='恶心、呕吐、腹泻、皮疹',
                 instructions='饭后温水送服，疗程一般为5-7天，不可自行停药',
                 quantity=2, owner_id=1),
            Drug(name='氨氯地平片', category='降压药', specification='5mg*28片',
                 dosage='口服，一次5mg（1片），一日1次，晨起服用',
                 production_date='2024-11-20', expiry_date='2026-11-20',
                 contraindications=json.dumps(['严重主动脉瓣狭窄', '肝功能不全者慎用'], ensure_ascii=False),
                 side_effects='头痛、水肿、头晕、面部潮红',
                 instructions='每日固定时间服用，不可突然停药，需定期监测血压',
                 quantity=1, owner_id=2),
            Drug(name='二甲双胍片', category='降糖药', specification='0.5g*20片',
                 dosage='口服，一次0.5g（1片），一日2次，随餐服用',
                 production_date='2025-03-10', expiry_date='2027-03-10',
                 contraindications=json.dumps(['肾功能不全', '糖尿病酮症酸中毒', '严重感染'], ensure_ascii=False),
                 side_effects='恶心、腹泻、腹胀、味觉异常',
                 instructions='随餐服用减少胃肠不适，禁止饮酒，定期检查肾功能',
                 quantity=1, owner_id=2),
            Drug(name='感冒灵颗粒', category='感冒药', specification='10g*9袋',
                 dosage='口服，一次1袋，一日3次，温水冲服',
                 production_date='2025-06-01', expiry_date='2026-06-01',
                 contraindications=json.dumps(['严重肝肾功能不全者慎用', '对本品过敏者禁用'], ensure_ascii=False),
                 side_effects='嗜睡、口干、头晕',
                 instructions='服药期间不得驾驶机动车，不能饮酒，3天症状未缓解应就医',
                 quantity=3, owner_id=1),
            Drug(name='布洛芬缓释胶囊', category='止痛药', specification='0.3g*20粒',
                 dosage='口服，一次0.3g（1粒），一日2次，饭后服用',
                 production_date='2025-02-20', expiry_date='2027-02-20',
                 contraindications=json.dumps(['消化性溃疡', '严重心功能不全', '哮喘患者慎用'], ensure_ascii=False),
                 side_effects='胃部不适、恶心、头痛、耳鸣',
                 instructions='饭后服用减轻胃部刺激，连续使用不超过5天',
                 quantity=2, owner_id=1),
            Drug(name='氯雷他定片', category='抗过敏药', specification='10mg*6片',
                 dosage='口服，一次10mg（1片），一日1次',
                 production_date='2024-09-15', expiry_date='2026-03-15',
                 contraindications=json.dumps(['对本品过敏者禁用', '肝功能受损者减量'], ensure_ascii=False),
                 side_effects='嗜睡、口干、头痛',
                 instructions='花粉季节每日服用，避免驾驶或高空作业',
                 quantity=1, owner_id=3),
            Drug(name='维生素D3滴剂', category='营养补充', specification='400IU*30粒',
                 dosage='口服，一次1粒，一日1次',
                 production_date='2025-04-01', expiry_date='2027-04-01',
                 contraindications=json.dumps(['高钙血症', '维生素D增多症'], ensure_ascii=False),
                 side_effects='过量可致高钙血症',
                 instructions='随餐或餐后服用，促进钙吸收，婴儿和老人常需补充',
                 quantity=2, owner_id=3),
            Drug(name='复方甘草片', category='止咳药', specification='100片',
                 dosage='口服，一次3-4片，一日3次',
                 production_date='2024-12-10', expiry_date='2025-12-10',
                 contraindications=json.dumps(['高血压患者慎用', '孕妇禁用', '醛固酮增多症患者禁用'], ensure_ascii=False),
                 side_effects='水肿、高血压、低血钾',
                 instructions='含服效果更佳，不宜长期服用，连续服用不超过7天',
                 quantity=1, owner_id=2),
        ]
        for d in drugs:
            db.session.add(d)
        db.session.commit()
        print('数据库初始化完成，已添加示例数据。')
