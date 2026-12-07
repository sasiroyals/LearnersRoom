package judge;

public class QuadNode {
    public boolean val, isLeaf;
    public QuadNode topLeft, topRight, bottomLeft, bottomRight;
    public QuadNode() {}
    public QuadNode(boolean val, boolean isLeaf) { this.val = val; this.isLeaf = isLeaf; }
    public QuadNode(boolean val, boolean isLeaf, QuadNode topLeft, QuadNode topRight, QuadNode bottomLeft, QuadNode bottomRight) {
        this.val = val; this.isLeaf = isLeaf; this.topLeft = topLeft; this.topRight = topRight; this.bottomLeft = bottomLeft; this.bottomRight = bottomRight;
    }
}
