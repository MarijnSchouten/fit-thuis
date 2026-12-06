import plistlib, uuid, sys
U = lambda: str(uuid.uuid4()).upper()


def out(name, uid, coerce=None):
    v = {'OutputName': name, 'OutputUUID': uid, 'Type': 'ActionOutput'}
    if coerce:
        v['Aggrandizements'] = [{'CoercionItemClass': coerce, 'Type': 'WFCoercionVariableAggrandizement'}]
    return {'Value': v, 'WFSerializationType': 'WFTextTokenAttachment'}


def act(ident, **p):
    return {'WFWorkflowActionIdentifier': ident, 'WFWorkflowActionParameters': p}


def qty(var, unit):
    return {'Value': {'Magnitude': var, 'Unit': unit}, 'WFSerializationType': 'WFQuantityFieldValue'}


d, m, k, s = U(), U(), U(), U()
inp = {'Value': {'Type': 'ExtensionInput'}, 'WFSerializationType': 'WFTextTokenAttachment'}


def get(key, uid, name):
    return act('is.workflow.actions.getvalueforkey', UUID=uid, CustomOutputName=name, WFDictionaryKey=key,
               WFGetDictionaryValueType='Value', WFInput=out('Woordenboek', d, 'WFDictionaryContentItem'))


actions = [
    act('is.workflow.actions.comment', UUID=U(),
        WFCommentActionText='Fit Thuis stuurt na een training de minuten, kcal en begintijd mee. '
                            'Deze opdracht zet de training in Apple Gezondheid. '
                            'Liever een ander soort training? Tik hieronder op het type.'),
    act('is.workflow.actions.detect.dictionary', UUID=d, CustomOutputName='Woordenboek', WFInput=inp),
    get('minuten', m, 'Minuten'),
    get('kcal', k, 'Kcal'),
    get('start', s, 'Start'),
    act('is.workflow.actions.health.workout.log', UUID=U(),
        WFWorkoutReadableActivityType='Functional Strength Training',
        WFWorkoutDate=out('Start', s, 'WFDateContentItem'),
        WFWorkoutDuration=qty(out('Minuten', m, 'WFNumberContentItem'), 'min'),
        WFWorkoutCaloriesQuantity=qty(out('Kcal', k, 'WFNumberContentItem'), 'kcal')),
]
root = {
    'WFWorkflowActions': actions,
    'WFWorkflowClientVersion': '2700.0.4', 'WFWorkflowClientRelease': '26A0000a',
    'WFWorkflowMinimumClientVersion': 900, 'WFWorkflowMinimumClientVersionString': '900',
    'WFWorkflowIcon': {'WFWorkflowIconGlyphNumber': 61440, 'WFWorkflowIconStartColor': 431817727},
    'WFWorkflowImportQuestions': [], 'WFWorkflowInputContentItemClasses': ['WFStringContentItem'],
    'WFWorkflowOutputContentItemClasses': [], 'WFWorkflowTypes': [], 'WFWorkflowHasOutputFallback': False,
    'WFWorkflowHasShortcutInputVariables': True, 'WFQuickActionSurfaces': [],
    'WFWorkflowName': 'Fit Thuis',
}
plistlib.dump(root, open(sys.argv[1], 'wb'), fmt=plistlib.FMT_XML)
