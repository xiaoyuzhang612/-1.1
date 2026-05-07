import os
import json
from flask import Flask, request, jsonify
from flask_cors import CORS
from models import db, Drug, FamilyMember
from init_db import init_db
import ai_service

app = Flask(__name__)
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///medicine_box.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db.init_app(app)
CORS(app)

with app.app_context():
    init_db(app)


# ========== 药品 CRUD ==========

@app.route('/api/drugs', methods=['GET'])
def get_drugs():
    owner_id = request.args.get('owner_id', type=int)
    query = Drug.query
    if owner_id:
        query = query.filter_by(owner_id=owner_id)
    drugs = query.order_by(Drug.created_at.desc()).all()
    return jsonify([d.to_dict() for d in drugs])


@app.route('/api/drugs', methods=['POST'])
def add_drug():
    data = request.get_json()
    drug = Drug(
        name=data.get('name', ''),
        category=data.get('category', ''),
        specification=data.get('specification', ''),
        dosage=data.get('dosage', ''),
        production_date=data.get('production_date'),
        expiry_date=data.get('expiry_date'),
        contraindications=json.dumps(data.get('contraindications', []), ensure_ascii=False),
        side_effects=data.get('side_effects', ''),
        instructions=data.get('instructions', ''),
        quantity=data.get('quantity', 1),
        owner_id=data.get('owner_id')
    )
    db.session.add(drug)
    db.session.commit()
    return jsonify(drug.to_dict()), 201


@app.route('/api/drugs/<int:drug_id>', methods=['DELETE'])
def delete_drug(drug_id):
    drug = Drug.query.get_or_404(drug_id)
    db.session.delete(drug)
    db.session.commit()
    return jsonify({'message': '删除成功'})


@app.route('/api/drugs/<int:drug_id>', methods=['PUT'])
def update_drug(drug_id):
    drug = Drug.query.get_or_404(drug_id)
    data = request.get_json()
    updatable = ['name', 'category', 'specification', 'dosage', 'production_date',
                 'expiry_date', 'side_effects', 'instructions', 'quantity', 'owner_id']
    for field in updatable:
        if field in data:
            setattr(drug, field, data[field])
    if 'contraindications' in data:
        drug.contraindications = json.dumps(data['contraindications'], ensure_ascii=False)
    db.session.commit()
    return jsonify(drug.to_dict())


@app.route('/api/drugs/expiring', methods=['GET'])
def get_expiring_drugs():
    drugs = Drug.query.all()
    result = [d.to_dict() for d in drugs if d.is_expiring_soon() or d.is_expired()]
    return jsonify(result)


# ========== 家庭成员 ==========

@app.route('/api/family', methods=['GET'])
def get_family():
    members = FamilyMember.query.all()
    return jsonify([m.to_dict() for m in members])


@app.route('/api/family', methods=['POST'])
def add_family_member():
    data = request.get_json()
    member = FamilyMember(
        name=data.get('name', ''),
        age=data.get('age'),
        relation=data.get('relation', ''),
        health_tags=json.dumps(data.get('health_tags', []), ensure_ascii=False),
        avatar=data.get('avatar', '👤')
    )
    db.session.add(member)
    db.session.commit()
    return jsonify(member.to_dict()), 201


@app.route('/api/family/<int:member_id>', methods=['PUT'])
def update_family_member(member_id):
    member = FamilyMember.query.get_or_404(member_id)
    data = request.get_json()
    if 'name' in data:
        member.name = data['name']
    if 'age' in data:
        member.age = data['age']
    if 'relation' in data:
        member.relation = data['relation']
    if 'health_tags' in data:
        member.health_tags = json.dumps(data['health_tags'], ensure_ascii=False)
    if 'avatar' in data:
        member.avatar = data['avatar']
    db.session.commit()
    return jsonify(member.to_dict())


@app.route('/api/family/<int:member_id>', methods=['DELETE'])
def delete_family_member(member_id):
    member = FamilyMember.query.get_or_404(member_id)
    # Unassign drugs owned by this member
    Drug.query.filter_by(owner_id=member_id).update({'owner_id': None})
    db.session.delete(member)
    db.session.commit()
    return jsonify({'message': '删除成功'})


# ========== AI: 拍照识药 ==========

@app.route('/api/drugs/scan', methods=['POST'])
def scan_drug():
    if 'image' not in request.files:
        return jsonify({'error': '请上传图片'}), 400
    image_file = request.files['image']
    mime_type = image_file.content_type or 'image/jpeg'
    image_data = image_file.read()
    try:
        result = ai_service.scan_drug_image(image_data, mime_type)
        return jsonify(result)
    except Exception as e:
        return jsonify({'error': f'AI识别失败: {str(e)}', 'name': '识别失败', 'category': None}), 502


# ========== AI: 说明书解读 ==========

@app.route('/api/drugs/instruction', methods=['POST'])
def analyze_instruction():
    if 'image' not in request.files:
        return jsonify({'error': '请上传说明书图片'}), 400
    image_file = request.files['image']
    mime_type = image_file.content_type or 'image/jpeg'
    image_data = image_file.read()
    try:
        result = ai_service.analyze_instruction(image_data, mime_type)
        return jsonify({'result': result})
    except Exception as e:
        return jsonify({'error': f'AI解读失败: {str(e)}'}), 502


# ========== AI: 药物冲突检测 ==========

@app.route('/api/safety/check-interaction', methods=['POST'])
def check_interaction():
    data = request.get_json()
    drug_ids = data.get('drug_ids', [])
    drugs = Drug.query.filter(Drug.id.in_(drug_ids)).all()
    if len(drugs) < 2:
        return jsonify({'error': '请至少选择2种药品'}), 400
    drugs_info = [d.to_dict() for d in drugs]
    try:
        result = ai_service.check_drug_interaction(drugs_info)
        return jsonify(result)
    except Exception as e:
        return jsonify({'error': f'AI检测失败: {str(e)}'}), 502


# ========== AI: 禁忌扫描 ==========

@app.route('/api/safety/check-contraindication', methods=['POST'])
def check_contraindication():
    data = request.get_json()
    member_id = data.get('member_id')
    drug_id = data.get('drug_id')

    member = FamilyMember.query.get_or_404(member_id)
    drug = Drug.query.get_or_404(drug_id)

    health_tags = json.loads(member.health_tags) if member.health_tags else []
    drug_info = drug.to_dict()
    try:
        result = ai_service.check_contraindication(drug_info, health_tags)
        result['member_name'] = member.name
        result['drug_name'] = drug.name
        return jsonify(result)
    except Exception as e:
        return jsonify({'error': f'AI检测失败: {str(e)}'}), 502


# ========== AI: 用药咨询 ==========

@app.route('/api/safety/consult', methods=['POST'])
def consult_medication():
    data = request.get_json()
    symptoms = data.get('symptoms', '')
    if not symptoms:
        return jsonify({'error': '请描述您的症状'}), 400
    drugs = Drug.query.all()
    drugs_info = [d.to_dict() for d in drugs]
    try:
        result = ai_service.consult_medication(symptoms, drugs_info)
        return jsonify({'result': result})
    except Exception as e:
        return jsonify({'error': f'AI咨询失败: {str(e)}'}), 502


# ========== AI: 语音问答 ==========

@app.route('/api/voice/ask', methods=['POST'])
def voice_ask():
    data = request.get_json()
    question = data.get('question', '')
    if not question:
        return jsonify({'error': '请输入问题'}), 400
    drug_context = None
    if data.get('drug_id'):
        drug = Drug.query.get(data['drug_id'])
        if drug:
            drug_context = drug.to_dict()
    try:
        result = ai_service.voice_ask(question, drug_context)
        return jsonify({'result': result})
    except Exception as e:
        return jsonify({'error': f'AI服务调用失败: {str(e)}'}), 502


# ========== AI: 智能补货 ==========

@app.route('/api/smart/restock', methods=['POST'])
def restock_suggestion():
    drugs = Drug.query.all()
    drugs_info = [d.to_dict() for d in drugs]
    try:
        result = ai_service.restock_suggestion(drugs_info)
        return jsonify(result)
    except Exception as e:
        return jsonify({'error': f'AI服务调用失败: {str(e)}'}), 502


# ========== AI: 社区置换 ==========

@app.route('/api/smart/community', methods=['POST'])
def community_suggestion():
    drugs = Drug.query.all()
    drugs_info = [d.to_dict() for d in drugs]
    try:
        result = ai_service.community_suggestion(drugs_info)
        return jsonify(result)
    except Exception as e:
        return jsonify({'error': f'AI服务调用失败: {str(e)}'}), 502


if __name__ == '__main__':
    app.run(debug=True, port=5000)
