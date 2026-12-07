# The Java runner's Lambda image (built by infra/cdk when cdk.json says "javaRunner": "on").
# Build context: the repository root. Only the files named below are sent (IgnoreMode.DOCKER in the stack).
FROM public.ecr.aws/lambda/python:3.13

# A full JDK: javac for the answer, java to run it, and the jdk.jdi module for recording it line by line
RUN (command -v dnf >/dev/null && dnf install -y java-21-amazon-corretto-devel && dnf clean all) \
 || (microdnf install -y java-21-amazon-corretto-devel && microdnf clean all)

COPY tests/java/judge/ /opt/lr/src/judge/
COPY infra/java-runner/JudgeTrace.java /opt/lr/src/
RUN javac -nowarn -encoding UTF-8 -d /opt/lr/judge /opt/lr/src/judge/*.java \
 && javac -nowarn -encoding UTF-8 -d /opt/lr/tracer /opt/lr/src/JudgeTrace.java

COPY src/judge/harness.py infra/java-runner/runner.py ${LAMBDA_TASK_ROOT}/

ENV LR_JUDGE_CLASSES=/opt/lr/judge LR_TRACER=/opt/lr/tracer LR_SWEEP=1
CMD ["runner.handler"]
