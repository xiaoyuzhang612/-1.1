import os
import json
import base64
import requests

MIMO_API_KEY = os.environ.get('MIMO_API_KEY', 'sk-cbms4r55bvo4bvft3wf3goan3id4roo1yk6uo5tfat6m2nkv')
MIMO_API_URL = 'https://api.xiaomimimo.com/v1/chat/completions'


def _call_mimo(messages, model=None):
    headers = {
        'Authorization': f'Bearer {MIMO_API_KEY}',
        'Content-Type': 'application/json'
    }
    payload = {
        'model': model or 'mimo-v2-pro',
        'messages': messages,
        'temperature': 0.7,
        'max_tokens': 2048
    }
    resp = requests.post(MIMO_API_URL, headers=headers, json=payload, timeout=60)
    resp.raise_for_status()
    data = resp.json()
    return data['choices'][0]['message']['content']


def _image_to_base64(image_data, mime_type='image/jpeg'):
    if isinstance(image_data, str) and os.path.isfile(image_data):
        with open(image_data, 'rb') as f:
            image_data = f.read()
    encoded = base64.b64encode(image_data).decode('utf-8')
    return f'data:{mime_type};base64,{encoded}'


# ---- 拍照识药 ----
def scan_drug_image(image_data, mime_type='image/jpeg'):
    img_b64 = _image_to_base64(image_data, mime_type)
    messages = [
        {
            'role': 'user',
            'content': [
                {
                    'type': 'image_url',
                    'image_url': {'url': img_b64}
                },
                {
                    'type': 'text',
                    'text': '''请仔细识别这张药盒/药品照片，提取以下信息，以JSON格式返回：
{
    "name": "药品名称",
    "category": "药品分类（如：感冒药、止痛药、降压药、维生素等）",
    "specification": "规格（如：0.25g*24片）",
    "dosage": "用法用量（如：口服，一次1-2片，一日3次，饭后服用）",
    "production_date": "生产日期（格式YYYY-MM-DD，如无法识别则填null）",
    "expiry_date": "有效期至（格式YYYY-MM-DD，如无法识别则填null）",
    "contraindications": ["禁忌症1", "禁忌症2"],
    "side_effects": "常见副作用描述",
    "instructions": "核心服用说明（吃几次、饭前/饭后、注意事项）"
}
如果某项信息无法从照片中识别，请填null。请仅返回JSON，不要添加其他文字。'''
                }
            ]
        }
    ]
    result = _call_mimo(messages, model='mimo-v2-omni')
    try:
        clean = result.strip()
        if clean.startswith('```'):
            clean = clean.split('```')[1]
            if clean.startswith('json'):
                clean = clean[4:]
            clean = clean.strip()
        return json.loads(clean)
    except json.JSONDecodeError:
        return {'raw_text': result, 'name': '识别失败', 'category': None}


# ---- 说明书解读 ----
def analyze_instruction(image_data, mime_type='image/jpeg'):
    img_b64 = _image_to_base64(image_data, mime_type)
    messages = [
        {
            'role': 'user',
            'content': [
                {
                    'type': 'image_url',
                    'image_url': {'url': img_b64}
                },
                {
                    'type': 'text',
                    'text': '''请仔细阅读这张药品说明书照片，提取最核心的用药信息，用简洁易懂的语言总结，格式如下：

**服用方法**
- 每次用量：？
- 每日次数：？
- 服用时间：饭前/饭后/睡前？

**关键禁忌**
- 不能和什么一起吃？
- 什么人不能吃？

**常见副作用**
- ？

**特别注意**
- 能不能喝酒？
- 需要避免什么？

请用通俗语言，让老人和小孩也能看懂。如果某项信息不在说明书中，注明"说明书未提及"。'''
                }
            ]
        }
    ]
    return _call_mimo(messages, model='mimo-v2-omni')


# ---- 禁忌扫描 ----
def check_contraindication(drug_info, health_tags):
    drug_text = json.dumps(drug_info, ensure_ascii=False) if isinstance(drug_info, dict) else str(drug_info)
    tags_text = '、'.join(health_tags) if health_tags else '无特殊健康标签'
    messages = [
        {
            'role': 'user',
            'content': f'''你是一位专业的用药安全顾问。请分析以下药品信息与家庭成员健康档案的匹配度：

**药品信息**：{drug_text}

**家庭成员健康状况**：{tags_text}

请逐一检查该药品的禁忌症是否与该成员的健康状况冲突，给出详细分析：

1. **风险等级**：高风险/中风险/低风险/安全
2. **冲突详情**：具体哪些禁忌与健康状况冲突
3. **建议**：是否建议该成员使用此药品

请以JSON格式返回：
{{
    "risk_level": "高风险/中风险/低风险/安全",
    "conflicts": ["冲突1", "冲突2"],
    "suggestion": "具体建议"
}}'''
        }
    ]
    result = _call_mimo(messages)
    try:
        clean = result.strip()
        if clean.startswith('```'):
            clean = clean.split('```')[1]
            if clean.startswith('json'):
                clean = clean[4:]
            clean = clean.strip()
        return json.loads(clean)
    except json.JSONDecodeError:
        return {'risk_level': '未知', 'conflicts': [], 'suggestion': result}


# ---- 药物协同风险 ----
def check_drug_interaction(drugs_list):
    drugs_text = '\n'.join([
        f"- {d['name']}（{d.get('category', '')}）: {d.get('dosage', '')} 禁忌: {d.get('contraindications', [])}"
        for d in drugs_list
    ])
    messages = [
        {
            'role': 'user',
            'content': f'''你是一位专业的临床药师。请分析以下同时服用的药品之间是否存在药物相互作用风险：

{drugs_text}

请分析：
1. 这些药物之间是否存在药理学上的相互作用？
2. 是否有增强毒性或降低疗效的风险？
3. 给出具体的用药建议

请以JSON格式返回：
{{
    "risk_level": "高风险/中风险/低风险/安全",
    "interactions": [
        {{
            "drug_pair": "药品A + 药品B",
            "risk": "具体风险描述",
            "mechanism": "作用机制"
        }}
    ],
    "suggestion": "用药建议"
}}'''
        }
    ]
    result = _call_mimo(messages)
    try:
        clean = result.strip()
        if clean.startswith('```'):
            clean = clean.split('```')[1]
            if clean.startswith('json'):
                clean = clean[4:]
            clean = clean.strip()
        return json.loads(clean)
    except json.JSONDecodeError:
        return {'risk_level': '未知', 'interactions': [], 'suggestion': result}


# ---- 用药咨询 ----
def consult_medication(symptoms, available_drugs):
    drugs_text = '\n'.join([
        f"- {d['name']}（{d.get('category', '')}）: {d.get('dosage', '')}"
        for d in available_drugs
    ]) if available_drugs else '药箱目前为空'
    messages = [
        {
            'role': 'user',
            'content': f'''你是一位家庭医护顾问。用户描述了以下症状，请根据药箱中现有的药品给出建议：

**用户症状**：{symptoms}

**药箱现有药品**：
{drugs_text}

请给出：
1. 可能的病因分析
2. 推荐使用药箱中的哪些药品
3. 具体用药方法
4. 是否需要就医

请在回答末尾注明：以上建议仅供参考，如有不适请及时就医。'''
        }
    ]
    return _call_mimo(messages)


# ---- 语音问答 ----
def voice_ask(question, drug_context=None):
    context = ''
    if drug_context:
        context = f'\n\n参考药品信息：{json.dumps(drug_context, ensure_ascii=False)}'
    messages = [
        {
            'role': 'system',
            'content': '你是一位友好专业的家庭用药助手"小药箱"，请用简洁通俗的语言回答用药问题，语气亲切温暖。回答控制在100字以内。'
        },
        {
            'role': 'user',
            'content': f'{question}{context}'
        }
    ]
    return _call_mimo(messages)


# ---- 智能补货建议 ----
def restock_suggestion(drugs_list):
    drugs_text = '\n'.join([
        f"- {d['name']}：数量{d.get('quantity', 1)}，有效期至{d.get('expiry_date', '未知')}，分类{d.get('category', '未知')}"
        for d in drugs_list
    ])
    messages = [
        {
            'role': 'user',
            'content': f'''你是一位智能药箱管家。请根据当前药箱库存情况，给出补货建议：

{drugs_text}

请分析：
1. 哪些药品即将用完或已过期需要补充？
2. 根据季节（当前5月，春夏之交），建议家中常备哪些药品？
3. 给出补货优先级排序

请以JSON格式返回：
{{
    "urgent_restock": [{{"name": "药品名", "reason": "原因"}}],
    "seasonal_recommend": [{{"name": "推荐药品", "reason": "原因"}}],
    "priority_order": ["按优先级排序的药品列表"]
}}'''
        }
    ]
    result = _call_mimo(messages)
    try:
        clean = result.strip()
        if clean.startswith('```'):
            clean = clean.split('```')[1]
            if clean.startswith('json'):
                clean = clean[4:]
            clean = clean.strip()
        return json.loads(clean)
    except json.JSONDecodeError:
        return {'urgent_restock': [], 'seasonal_recommend': [], 'priority_order': [], 'raw': result}


# ---- 社区置换建议 ----
def community_suggestion(drugs_list):
    drugs_text = '\n'.join([
        f"- {d['name']}：数量{d.get('quantity', 1)}，有效期至{d.get('expiry_date', '未知')}，分类{d.get('category', '未知')}"
        for d in drugs_list
    ])
    messages = [
        {
            'role': 'user',
            'content': f'''你是一位社区药品共享顾问。以下是一个家庭的药箱库存：

{drugs_text}

请分析：
1. 哪些药品即将过期且用量不大，适合捐赠或置换？
2. 社区中可能有哪些人需要这些药品？
3. 给出社区共享建议

请以JSON格式返回：
{{
    "shareable": [{{"name": "药品名", "expiry": "有效期", "reason": "建议共享原因"}}],
    "community_need": ["社区常见需求"],
    "suggestion": "社区共享总体建议"
}}'''
        }
    ]
    result = _call_mimo(messages)
    try:
        clean = result.strip()
        if clean.startswith('```'):
            clean = clean.split('```')[1]
            if clean.startswith('json'):
                clean = clean[4:]
            clean = clean.strip()
        return json.loads(clean)
    except json.JSONDecodeError:
        return {'shareable': [], 'community_need': [], 'suggestion': result}
